// sptd-blur: the only way a spotter's photo gets into storage. Verify JWT: ON.
// The photo arrives here, number plates and faces are blurred, and only the blurred copy is saved.
// If the blur fails for any reason, nothing is saved and the spotter is asked to try again.
// Secret: PLATE_RECOGNIZER_TOKEN. Optional: BLUR_DAILY_LIMIT (photos per spotter per day, default 40).
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGINS = (Deno.env.get('SPTD_ORIGINS') || 'https://www.sptd.uk,https://sptd.uk,http://localhost:8001').split(',');
const LIMIT = Number(Deno.env.get('BLUR_DAILY_LIMIT') || 40);
const MAX_BYTES = 3_000_000;   // Plate Recognizer's limit is 3 MB
const BUCKET = 'sptd-spots';
const FAILED = 'Couldn\'t blur that photo, so it wasn\'t sent. Try again in a minute.';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type Blurred = { image: Uint8Array; plates: number; faces: number };

// ---------- The blur provider. To change provider, rewrite this one function. ----------
// Must return the blurred JPEG, or throw. Never return the original.
async function blurPhoto(photo: Uint8Array): Promise<Blurred> {
  const token = Deno.env.get('PLATE_RECOGNIZER_TOKEN')!;
  let res: Response;
  for (let attempt = 1; ; attempt++) {
    const form = new FormData();
    form.append('upload', new Blob([photo], { type: 'image/jpeg' }), 'photo.jpg');
    form.append('plates', '10');   // 1 to 10, 10 is the strongest blur
    form.append('faces', '10');
    res = await fetch('https://blur.platerecognizer.com/v1/blur', {
      method: 'POST',
      headers: { Authorization: `Token ${token}` },
      body: form,
      signal: AbortSignal.timeout(30_000),
    });
    if (res.status !== 429 || attempt === 3) break;
    await res.body?.cancel();
    await new Promise((r) => setTimeout(r, 1200 * attempt));   // too many at once: wait, then try again
  }
  if (!res.ok) throw new Error(`provider status ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data?.plates) || !Array.isArray(data?.faces) || !data?.blur?.base64) throw new Error('provider sent no blurred photo');
  const image = Uint8Array.from(atob(data.blur.base64), (c) => c.charCodeAt(0));
  return { image, plates: data.plates.length, faces: data.faces.length };
}

const isJpeg = (b: Uint8Array) => b.length > 1000 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
const same = (a: Uint8Array, b: Uint8Array) => a.length === b.length && a.every((v, i) => v === b[i]);

function cors(req: Request) {
  const o = req.headers.get('origin') || '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

Deno.serve(async (req) => {
  const headers = { ...cors(req), 'Content-Type': 'application/json' };
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

  try {
    if (!Deno.env.get('PLATE_RECOGNIZER_TOKEN')) return reply({ error: 'Photo blurring isn\'t set up yet, so spots can\'t be sent.' }, 503);

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: { user } } = await admin.auth.getUser(jwt);
    if (!user) return reply({ error: 'Sign in first' }, 401);

    const form = await req.formData().catch(() => null);
    const spot = String(form?.get('spot') || '');
    const n = String(form?.get('n') || '');
    const file = form?.get('photo');
    if (!UUID.test(spot) || !/^[1-4]$/.test(n) || !(file instanceof Blob)) return reply({ error: 'That photo didn\'t arrive properly. Try again.' }, 400);
    if (file.size > MAX_BYTES) return reply({ error: 'That photo is too big.' }, 413);
    const photo = new Uint8Array(await file.arrayBuffer());
    if (!isJpeg(photo)) return reply({ error: 'That photo couldn\'t be read.' }, 400);

    // Photos can't be added to or swapped on a spot that has already been sent.
    const { data: sent, error: sentErr } = await admin.from('sptd_spots').select('id').eq('id', spot).maybeSingle();
    if (sentErr) throw new Error('spot check: ' + sentErr.message);
    if (sent) return reply({ error: 'That spot has already been sent.' }, 409);

    // Daily limit per spotter, because every photo uses up the monthly allowance.
    const since = new Date(Date.now() - 864e5).toISOString();
    const { count, error: countErr } = await admin.from('sptd_photo_blurs').select('id', { count: 'exact', head: true })
      .eq('user_id', user.id).gte('created_at', since);
    if (countErr) throw new Error('limit check: ' + countErr.message);
    if ((count || 0) >= LIMIT) return reply({ error: 'That\'s enough photos for today. Come back tomorrow.' }, 429);
    const path = `${user.id}/${spot}/${n}.jpg`;
    const { data: row, error: rowErr } = await admin.from('sptd_photo_blurs').insert({ user_id: user.id, path }).select('id').single();
    if (rowErr) throw new Error('log: ' + rowErr.message);

    const out = await blurPhoto(photo);
    if (!isJpeg(out.image)) throw new Error('blurred photo is not a JPEG');
    if (out.plates + out.faces > 0 && same(out.image, photo)) throw new Error('photo came back unchanged');

    const { error: upErr } = await admin.storage.from(BUCKET).upload(path, out.image, { contentType: 'image/jpeg', upsert: false });
    if (upErr) throw new Error('save: ' + upErr.message);
    // If this fails the counts stay empty, and Review shows "Check the plate".
    await admin.from('sptd_photo_blurs').update({ plates: out.plates, faces: out.faces }).eq('id', row.id);
    return reply({ path, plates: out.plates, faces: out.faces });
  } catch (e) {
    console.error('sptd-blur failed:', (e as Error).message);
    return reply({ error: FAILED }, 502);
  }
});
