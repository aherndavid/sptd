// sptd-plate: number plate -> make and model, so spotters don't have to search the list.
// Uses UK Vehicle Data (paid per lookup). Verify JWT: ON.
// Secret: UKVD_API_KEY (from the UK Vehicle Data control panel). Optional: PLATE_DAILY_LIMIT (default 20 per spotter).
// The plate is never stored or logged: only that a lookup happened, for the daily limit.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGINS = (Deno.env.get('SPTD_ORIGINS') || 'https://www.sptd.uk,https://sptd.uk,http://localhost:8001').split(',');
const LIMIT = Number(Deno.env.get('PLATE_DAILY_LIMIT') || 20);

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

// Finds a field anywhere in the reply, so small changes to UKVD's layout don't break it.
function find(obj: unknown, key: string): string {
  if (!obj || typeof obj !== 'object') return '';
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (k === key && (typeof v === 'string' || typeof v === 'number') && String(v).trim()) return String(v).trim();
  }
  for (const v of Object.values(obj as Record<string, unknown>)) {
    const r = find(v, key);
    if (r) return r;
  }
  return '';
}

Deno.serve(async (req) => {
  const headers = { ...cors(req), 'Content-Type': 'application/json' };
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

  try {
    const key = Deno.env.get('UKVD_API_KEY');
    if (!key) return reply({ error: 'Plate lookup isn\'t set up yet' }, 503);

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: { user } } = await admin.auth.getUser(jwt);
    if (!user) return reply({ error: 'Sign in first' }, 401);

    const { plate } = await req.json().catch(() => ({}));
    const vrm = String(plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (vrm.length < 2 || vrm.length > 8) return reply({ error: 'That doesn\'t look like a UK plate' }, 400);

    // Daily limit per spotter: each lookup costs money.
    const since = new Date(Date.now() - 864e5).toISOString();
    const { count } = await admin.from('sptd_plate_lookups').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).gte('looked_at', since);
    if ((count || 0) >= LIMIT) return reply({ error: 'That\'s enough plate lookups for today. Search the list instead.' }, 429);
    await admin.from('sptd_plate_lookups').insert({ user_id: user.id });

    const u = new URL('https://uk1.ukvehicledata.co.uk/api/datapackage/VehicleData');
    u.searchParams.set('v', '2');
    u.searchParams.set('api_nullitems', '1');
    u.searchParams.set('auth_apikey', key);
    u.searchParams.set('key_VRM', vrm);
    const res = await fetch(u);
    const data = await res.json().catch(() => null);
    const status = find(data, 'StatusCode');
    if (!res.ok || !data || (status && status !== 'Success')) {
      const notFound = /NotFound|NoResults|KeyInvalid/i.test(status);
      return reply({ error: notFound ? 'No car found for that plate' : 'Plate lookup didn\'t work. Search the list instead.' }, notFound ? 404 : 502);
    }

    const make = find(data, 'Make');
    if (!make) return reply({ error: 'No car found for that plate' }, 404);
    return reply({
      make,
      model: find(data, 'Model'),            // e.g. "911 CARRERA S PDK"
      range: find(data, 'Range'),            // e.g. "911"
      variant: find(data, 'ModelVariant'),   // e.g. "CARRERA S"
      colour: find(data, 'Colour'),
      year: find(data, 'YearOfManufacture'),
    });
  } catch (e) {
    console.error('sptd-plate failed', (e as Error).message);
    return reply({ error: 'Plate lookup didn\'t work. Search the list instead.' }, 500);
  }
});
