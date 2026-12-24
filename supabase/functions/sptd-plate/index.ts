// sptd-plate: number plate -> make (and model where we can get it), so spotters don't have to search the list.
// Verify JWT: ON.
// Main source: DVLA Vehicle Enquiry Service (free). Gives make, colour and year, not the model.
//   Secret: DVLA_API_KEY. Optional: DVLA_API_URL (set to the UAT/test address if the key is a test key).
// Optional fallback: UK Vehicle Data (paid, gives the model too). Secret: UKVD_API_KEY. Used only if there's no DVLA key.
// Optional: PLATE_DAILY_LIMIT (default 20 per spotter).
// Photo in, car out: send a photo (multipart, field "photo") instead of a typed plate and the plate is read
//   by Plate Recognizer Snapshot (same PLATE_RECOGNIZER_TOKEN as sptd-blur; the account needs Snapshot).
//   Optional: PLATE_MMC=1 asks Plate Recognizer for make and model too (their paid add-on), so the model can be filled in.
// The plate is never stored, logged or sent back to the phone: only that a lookup happened, for the daily limit.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGINS = (Deno.env.get('SPTD_ORIGINS') || 'https://www.sptd.uk,https://sptd.uk,http://localhost:8001').split(',');
const LIMIT = Number(Deno.env.get('PLATE_DAILY_LIMIT') || 20);
const DVLA_URL = Deno.env.get('DVLA_API_URL') || 'https://driver-vehicle-licensing.api.gov.uk/vehicle-enquiry/v1/vehicles';
const FAILED = 'Plate lookup didn\'t work. Search the list instead.';
const SNAPSHOT_URL = Deno.env.get('SNAPSHOT_API_URL') || 'https://api.platerecognizer.com/v1/plate-reader/';
const MMC = Deno.env.get('PLATE_MMC') === '1';

type Read = { plate: string; make: string; model: string; colour: string };
// Reads the clearest UK plate in the photo. Returns null if there isn't one it's sure of.
async function readPlate(photo: Blob): Promise<Read | null> {
  const token = Deno.env.get('PLATE_RECOGNIZER_TOKEN');
  if (!token) throw new Error('PLATE_RECOGNIZER_TOKEN missing');
  const form = new FormData();
  form.append('upload', photo, 'photo.jpg');
  form.append('regions', 'gb');
  if (MMC) form.append('mmc', 'true');
  const res = await fetch(SNAPSHOT_URL, { method: 'POST', headers: { Authorization: `Token ${token}` }, body: form, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`snapshot status ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const best = (data?.results || []).filter((r: { score?: number }) => (r.score || 0) >= 0.7)
    .sort((a: { score: number }, b: { score: number }) => b.score - a.score)[0];
  if (!best?.plate) return null;
  const mm = (best.model_make || [])[0] || {};
  const col = (best.color || [])[0] || {};
  return {
    plate: String(best.plate),
    make: MMC && (mm.score || 0) >= 0.5 ? String(mm.make || '') : '',
    model: MMC && (mm.score || 0) >= 0.5 ? String(mm.model || '') : '',
    colour: MMC && (col.score || 0) >= 0.5 ? String(col.color || '') : '',
  };
}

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
    const dvlaKey = Deno.env.get('DVLA_API_KEY');
    const key = Deno.env.get('UKVD_API_KEY');
    const isPhoto = (req.headers.get('content-type') || '').startsWith('multipart/');
    if (!dvlaKey && !key && !(isPhoto && MMC)) return reply({ error: 'Plate lookup isn\'t set up yet' }, 503);

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: { user } } = await admin.auth.getUser(jwt);
    if (!user) return reply({ error: 'Sign in first' }, 401);

    let plate = '', read: Read | null = null;
    if (isPhoto) {
      const form = await req.formData().catch(() => null);
      const file = form?.get('photo');
      if (!(file instanceof Blob) || file.size > 3_000_000) return reply({ error: 'That photo couldn\'t be read' }, 400);
      // Reading counts towards the daily limit too, as it costs a lookup.
      const since = new Date(Date.now() - 864e5).toISOString();
      const { count } = await admin.from('sptd_plate_lookups').select('id', { count: 'exact', head: true })
        .eq('user_id', user.id).gte('looked_at', since);
      if ((count || 0) >= LIMIT) return reply({ error: 'That\'s enough plate lookups for today', noPlate: true }, 429);
      try { read = await readPlate(file); }
      catch (e) { console.error('sptd-plate read failed', (e as Error).message); return reply({ error: 'Couldn\'t read the plate', noPlate: true }, 502); }
      if (!read) return reply({ error: 'Couldn\'t see a number plate', noPlate: true }, 404);
      plate = read.plate;
      // Plate Recognizer already knew the car and there's no DVLA key: use what it said.
      if (!dvlaKey && !key) {
        await admin.from('sptd_plate_lookups').insert({ user_id: user.id });
        return read.make ? reply({ make: read.make, model: read.model, range: '', variant: '', colour: read.colour, year: '' })
          : reply({ error: 'No car found for that plate' }, 404);
      }
    } else {
      ({ plate } = await req.json().catch(() => ({})));
    }
    const vrm = String(plate || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (vrm.length < 2 || vrm.length > 8) return reply({ error: 'That doesn\'t look like a UK plate' }, 400);

    // Daily limit per spotter: stops anyone hammering the lookup (and UKVD lookups cost money).
    const since = new Date(Date.now() - 864e5).toISOString();
    const { count } = await admin.from('sptd_plate_lookups').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).gte('looked_at', since);
    if ((count || 0) >= LIMIT) return reply({ error: 'That\'s enough plate lookups for today. Search the list instead.' }, 429);
    await admin.from('sptd_plate_lookups').insert({ user_id: user.id });

    if (dvlaKey) {
      const res = await fetch(DVLA_URL, {
        method: 'POST',
        headers: { 'x-api-key': dvlaKey, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ registrationNumber: vrm }),
      });
      if (res.status === 404 || res.status === 400) return reply({ error: 'No car found for that plate' }, 404);
      if (res.status === 429) return reply({ error: 'Plate lookup is busy. Try again in a minute, or search the list.' }, 503);
      if (!res.ok) { console.error('sptd-plate DVLA status', res.status); return reply({ error: FAILED }, 502); }
      const v = await res.json().catch(() => null);
      if (!v?.make) return reply({ error: 'No car found for that plate' }, 404);
      return reply({
        make: String(v.make).trim(),
        // DVLA doesn't give the model. If Plate Recognizer read the same make from the photo, use its model.
        model: read?.model && read.make.toLowerCase() === String(v.make).trim().toLowerCase() ? read.model : '', range: '', variant: '',
        colour: v.colour ? String(v.colour).trim() : '',
        year: v.yearOfManufacture ? String(v.yearOfManufacture) : '',
      });
    }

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
      return reply({ error: notFound ? 'No car found for that plate' : FAILED }, notFound ? 404 : 502);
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
    return reply({ error: FAILED }, 500);
  }
});
