// sptd-blur: the only way a spotter's photo gets into storage. Verify JWT: ON.
// The photo arrives here, number plates and faces are blurred, and only the blurred copy is saved.
// If the blur fails for any reason, nothing is saved and the spotter is asked to try again.
// It also saves two smaller copies of the blurred photo for the feed and grids (1.m.jpg and 1.s.jpg beside 1.jpg), so pages
// load quickly. If those fail, the spot still goes through and the page shows the full photo instead.
// The logs show how long each step took. Secret: PLATE_RECOGNIZER_TOKEN. Optional: BLUR_DAILY_LIMIT (photos per spotter per day, default 40).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { Image } from 'https://deno.land/x/imagescript@1.3.0/mod.ts';
import Frame from 'https://deno.land/x/imagescript@1.3.0/v2/framebuffer.mjs';

const ORIGINS = (Deno.env.get('SPTD_ORIGINS') || 'https://www.sptd.uk,https://sptd.uk,http://localhost:8001').split(',');
const LIMIT = Number(Deno.env.get('BLUR_DAILY_LIMIT') || 40);
const MAX_BYTES = 3_000_000;   // Plate Recognizer's limit is 3 MB
const BUCKET = 'sptd-spots';
const FAILED = 'Couldn\'t blur that photo, so it wasn\'t sent. Try again in a minute.';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const BLUR_URL = Deno.env.get('BLUR_API_URL') || 'https://blur.platerecognizer.com/v1/blur';

// Every step has a time limit and is timed in the logs, so nothing can hang and the log shows which step was slow.
async function step<T>(name: string, secs: number, work: PromiseLike<T>): Promise<T> {
  const t0 = Date.now();
  let timer = 0;
  const late = new Promise<never>((_, no) => { timer = setTimeout(() => no(new Error(`${name}: no answer after ${secs}s`)), secs * 1000); });
  try { return await Promise.race([work, late]); }
  finally { clearTimeout(timer); console.log(`sptd-blur ${name}: ${((Date.now() - t0) / 1000).toFixed(1)}s`); }
}

type Blurred = { image: Uint8Array; plates: number; faces: number };

// ---------- The blur provider. To change provider, rewrite this one function. ----------
// Must return the blurred JPEG, or throw. Never return the original.
async function blurPhoto(photo: Uint8Array): Promise<Blurred> {
  const token = Deno.env.get('PLATE_RECOGNIZER_TOKEN')!;
  // One try: send the photo and read the whole answer. A fresh request each time.
  const ask = async () => {
    const form = new FormData();
    form.append('upload', new Blob([photo], { type: 'image/jpeg' }), 'photo.jpg');
    form.append('plates', '10');   // 1 to 10, 10 is the strongest blur
    form.append('faces', '10');
    form.append('logo', '');       // empty = plain blur. Left out, they cover each plate with their own logo (PL8REC)
    const res = await fetch(BLUR_URL, { method: 'POST', headers: { Authorization: `Token ${token}` }, body: form, signal: AbortSignal.timeout(26_000) });
    return { ok: res.ok, status: res.status, text: await res.text() };
  };
  let res: Awaited<ReturnType<typeof ask>> | null = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try { res = await step(`blur service, try ${attempt}`, 25, ask()); }
    catch (e) { if (attempt === 2) throw e; console.error('sptd-blur trying again:', (e as Error).message); continue; }
    if (res.status !== 429 && res.status < 500) break;
    if (attempt === 1) await new Promise((r) => setTimeout(r, 1500));   // busy: wait, then try once more
  }
  if (!res) throw new Error('blur service: no answer');
  if (!res.ok) throw new Error(`blur service status ${res.status}: ${res.text.slice(0, 200)}`);
  const data = JSON.parse(res.text);
  if (!Array.isArray(data?.plates) || !Array.isArray(data?.faces) || !data?.blur?.base64) throw new Error('provider sent no blurred photo');
  const image = Uint8Array.from(atob(data.blur.base64), (c) => c.charCodeAt(0));
  return { image, plates: data.plates.length, faces: data.faces.length };
}

// The smaller copies: longest side in pixels, JPEG quality (1 to 100). Keep in step with saveSmallCopies in index.html.
const SIZES: [string, number, number][] = [['m', 1080, 78], ['s', 480, 72]];
async function smallCopies(blurred: Uint8Array): Promise<[string, Uint8Array][]> {
  const img = await Image.decode(blurred);
  if (!(img instanceof Image)) throw new Error('not a still photo');
  // Image.resize only does nearest neighbour, which looks jagged when shrinking. So: halve smoothly until close, then a cubic step.
  const shrink = (w: number, h: number) => {
    // deno-lint-ignore no-explicit-any
    let f: any = new Frame(img.width, img.height, img.bitmap.slice());
    while (f.width >= w * 2) f = f.resize('linear', Math.round(f.width / 2), Math.round(f.height / 2));
    f = f.resize('cubic', w, h);
    const copy = new Image(w, h);
    copy.bitmap.set(f.u8);
    return copy;
  };
  const out: [string, Uint8Array][] = [];
  for (const [size, px, q] of SIZES) {
    const k = Math.min(1, px / Math.max(img.width, img.height));
    const copy = k < 1 ? shrink(Math.round(img.width * k), Math.round(img.height * k)) : img;
    out.push([size, await copy.encodeJPEG(q)]);
  }
  return out;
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
    // Take in the whole request before replying to anything. If we reply first, a photo-sized upload is left half read,
    // Supabase never passes the reply on, and the page hangs instead of showing the error.
    const body = await step('receiving photo', 60, req.arrayBuffer());

    if (!Deno.env.get('PLATE_RECOGNIZER_TOKEN')) {
      console.error('sptd-blur failed: the PLATE_RECOGNIZER_TOKEN secret is missing or empty');
      return reply({ error: 'Photo blurring isn\'t set up yet, so spots can\'t be sent.' }, 503);
    }

    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const jwt = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
    const { data: { user } } = await step('sign-in check', 10, admin.auth.getUser(jwt));
    if (!user) return reply({ error: 'Sign in first' }, 401);

    const form = await new Response(body, { headers: { 'Content-Type': req.headers.get('content-type') || '' } }).formData().catch(() => null);
    const spot = String(form?.get('spot') || '');
    const n = String(form?.get('n') || '');
    const file = form?.get('photo');
    if (!UUID.test(spot) || !/^[1-4]$/.test(n) || !(file instanceof Blob)) return reply({ error: 'That photo didn\'t arrive properly. Try again.' }, 400);
    if (file.size > MAX_BYTES) return reply({ error: 'That photo is too big.' }, 413);
    const photo = new Uint8Array(await file.arrayBuffer());
    if (!isJpeg(photo)) return reply({ error: 'That photo couldn\'t be read.' }, 400);

    // Photos can't be added to or swapped on a spot that has already been sent.
    const { data: sent, error: sentErr } = await step('spot check', 10, admin.from('sptd_spots').select('id').eq('id', spot).maybeSingle());
    if (sentErr) throw new Error('spot check: ' + sentErr.message);
    if (sent) return reply({ error: 'That spot has already been sent.' }, 409);

    // Daily limit per spotter, because every photo uses up the monthly allowance.
    const since = new Date(Date.now() - 864e5).toISOString();
    const { count, error: countErr } = await step('limit check', 10, admin.from('sptd_photo_blurs').select('id', { count: 'exact' })
      .eq('user_id', user.id).gte('created_at', since).limit(1));   // not head: true, which hides the reason for an error
    if (countErr) throw new Error('limit check: ' + countErr.message);
    if ((count || 0) >= LIMIT) return reply({ error: 'That\'s enough photos for today. Come back tomorrow.' }, 429);
    const path = `${user.id}/${spot}/${n}.jpg`;
    const { data: row, error: rowErr } = await step('log', 10, admin.from('sptd_photo_blurs').insert({ user_id: user.id, path }).select('id').single());
    if (rowErr) throw new Error('log: ' + rowErr.message);

    const out = await blurPhoto(photo);
    if (!isJpeg(out.image)) throw new Error('blurred photo is not a JPEG');
    if (out.plates + out.faces > 0 && same(out.image, photo)) throw new Error('photo came back unchanged');

    const { error: upErr } = await step('saving', 20, admin.storage.from(BUCKET).upload(path, out.image, { contentType: 'image/jpeg', upsert: false }));
    if (upErr) throw new Error('save: ' + upErr.message);
    // The smaller copies, from the blurred photo only. Not fatal: without them the page loads the full photo.
    try {
      const copies = await step('small copies', 10, smallCopies(out.image));
      await step('saving small copies', 15, Promise.all(copies.map(async ([size, bytes]) => {
        const { error } = await admin.storage.from(BUCKET).upload(path.replace(/\.jpg$/, `.${size}.jpg`), bytes, { contentType: 'image/jpeg', upsert: true });
        if (error) throw new Error(error.message);
      })));
    } catch (e) { console.error('sptd-blur small copies failed (spot still saved):', (e as Error).message); }
    // If this fails the counts stay empty, and Review shows "Check the plate".
    await step('counts', 5, admin.from('sptd_photo_blurs').update({ plates: out.plates, faces: out.faces }).eq('id', row.id)).catch(() => null);
    return reply({ path, plates: out.plates, faces: out.faces });
  } catch (e) {
    console.error('sptd-blur failed:', (e as Error).message);
    return reply({ error: FAILED }, 502);
  }
});
