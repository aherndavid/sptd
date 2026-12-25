// sptd-identify: looks at photos and says what car it is. Verify JWT: ON.
// Uses Claude (Anthropic API) to recognise the car from the photos.
// Two ways in:
//   JSON { spot }: admins in Review. Uses the spot's saved (already blurred) photos. No limit.
//   multipart "photo" (1 or 2): any signed-in spotter, from the spot form, before sending. The photos come
//     straight from their phone. Limited per spotter per day (CAR_CHECK_DAILY_LIMIT, default 30), counted in
//     sptd_car_checks (migration 20261225_sptd_car_checks.sql). If that table isn't there, spotter checks are refused.
// Secret: ANTHROPIC_API_KEY (from console.anthropic.com → API keys).
// Nothing is stored: the answer goes back to the page, and an admin checks every spot before it goes live.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { encodeBase64 } from 'jsr:@std/encoding@1/base64';

const ORIGINS = (Deno.env.get('SPTD_ORIGINS') || 'https://www.sptd.uk,https://sptd.uk,http://localhost:8001').split(',');
const BUCKET = 'sptd-spots';
const LIMIT = Number(Deno.env.get('CAR_CHECK_DAILY_LIMIT') || 30);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

const SYSTEM = `You identify cars and motorbikes from photos for SPTD, a UK car-spotting site.
Number plates and faces in the photos may be blurred on purpose; work from the car's shape, badges, lights, wheels and details. Never read out or mention a number plate.
Give the manufacturer as "make" (e.g. "Ferrari", "Mercedes-Benz", "Land Rover") and the model as people would name it (e.g. "360 Modena", "G-Class", "Defender 110").
Put a trim or special version in "variant" only if the photos show it (e.g. "Challenge Stradale", "GT3 RS"), otherwise leave it empty.
Confidence: "high" if badges or unmistakable details show it, "medium" if the shape is clear but the exact model or version could differ, "low" if it is a guess.
If there is no car or motorbike to identify, set is_vehicle to false and leave make and model empty.
"notes" is one short plain-English sentence for the admin, e.g. what gave it away or what to double-check.`;

const SCHEMA = {
  type: 'object',
  properties: {
    is_vehicle: { type: 'boolean' },
    make: { type: 'string' },
    model: { type: 'string' },
    variant: { type: 'string' },
    years: { type: 'string', description: 'Rough production years, e.g. "1999-2004", or empty' },
    colour: { type: 'string' },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    notes: { type: 'string' },
  },
  required: ['is_vehicle', 'make', 'model', 'variant', 'years', 'colour', 'confidence', 'notes'],
  additionalProperties: false,
};

Deno.serve(async (req) => {
  const headers = { ...cors(req), 'Content-Type': 'application/json' };
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

  try {
    if (!Deno.env.get('ANTHROPIC_API_KEY')) return reply({ error: 'Car checking isn\'t set up yet (no ANTHROPIC_API_KEY)' }, 503);

    const url = Deno.env.get('SUPABASE_URL')!;
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: `Bearer ${jwt}` } } });
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const images: Anthropic.Beta.BetaImageBlockParam[] = [];
    const jpeg = async (b: Blob): Promise<Anthropic.Beta.BetaImageBlockParam> =>
      ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: encodeBase64(new Uint8Array(await b.arrayBuffer())) } });

    if ((req.headers.get('content-type') || '').startsWith('multipart/')) {
      // A spotter checking their own photos before sending
      const { data: { user } } = await admin.auth.getUser(jwt);
      if (!user) return reply({ error: 'Sign in first' }, 401);
      const form = await req.formData().catch(() => null);
      const files = (form?.getAll('photo') || []).filter((f): f is File => f instanceof Blob).slice(0, 2);
      if (!files.length || files.some((f) => f.size > 1_500_000)) return reply({ error: 'Those photos couldn\'t be read' }, 400);
      const since = new Date(Date.now() - 864e5).toISOString();
      const { count, error: countErr } = await admin.from('sptd_car_checks').select('id', { count: 'exact' })
        .eq('user_id', user.id).gte('checked_at', since).limit(1);
      if (countErr) { console.error('sptd-identify limit check:', countErr.message); return reply({ error: 'Car checking isn\'t switched on yet' }, 503); }
      if ((count || 0) >= LIMIT) return reply({ error: 'That\'s enough car checks for today' }, 429);
      const { error: logErr } = await admin.from('sptd_car_checks').insert({ user_id: user.id });
      if (logErr) { console.error('sptd-identify log:', logErr.message); return reply({ error: 'Car checking isn\'t switched on yet' }, 503); }
      for (const f of files) images.push(await jpeg(f));
    } else {
      // An admin in Review
      const { data: isAdmin } = await asUser.rpc('sptd_is_admin');
      if (!isAdmin) return reply({ error: 'Admins only' }, 403);
      const { spot } = await req.json().catch(() => ({}));
      if (!UUID.test(String(spot || ''))) return reply({ error: 'Which spot?' }, 400);
      const { data: row, error } = await admin.from('sptd_spots').select('photos').eq('id', spot).maybeSingle();
      if (error || !row) return reply({ error: 'Spot not found' }, 404);
      for (const path of (row.photos as string[]).slice(0, 4)) {
        const { data: file } = await admin.storage.from(BUCKET).download(path);
        if (file) images.push(await jpeg(file));
      }
      if (!images.length) return reply({ error: 'Couldn\'t open the photos' }, 404);
    }

    const client = new Anthropic();
    const msg = await client.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',   // if the request is declined, the API retries it on a suitable fallback model
      output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: 'user', content: [...images, { type: 'text', text: 'What car is this?' }] }],
    });
    if (msg.stop_reason === 'refusal') return reply({ error: 'Couldn\'t check this one. Name it yourself.' }, 422);
    const text = msg.content.find((b) => b.type === 'text');
    if (!text || text.type !== 'text') return reply({ error: 'No answer came back' }, 502);
    const car = JSON.parse(text.text);
    if (!car.is_vehicle || !car.make) return reply({ error: 'No car found in the photos', notes: car.notes || '' }, 404);
    return reply(car);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return reply({ error: 'Too many checks at once. Try again in a minute.' }, 429);
    if (e instanceof Anthropic.AuthenticationError) { console.error('sptd-identify: ANTHROPIC_API_KEY was refused'); return reply({ error: 'Car checking key isn\'t working' }, 502); }
    if (e instanceof Anthropic.APIError) { console.error('sptd-identify API error', e.status, e.message); return reply({ error: 'Car check didn\'t work. Try again.' }, 502); }
    console.error('sptd-identify failed', (e as Error).message);
    return reply({ error: 'Car check didn\'t work. Try again.' }, 500);
  }
});
