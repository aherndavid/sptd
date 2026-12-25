// Makes the smaller copies (1.m.jpg and 1.s.jpg) for spot photos that don't have them yet: spots sent before v1.55.0,
// or any where sptd-blur couldn't make them. Copies are made from the saved photo, which is already blurred.
//   npm run small-photos          (asks for the key; add  -- --dry  to only count what's missing)
// The key is in Supabase → Project Settings → API Keys: either Legacy API Keys → service_role (Reveal), or a secret key (sb_secret_...). Paste it into the command only: never into a file,
// as GitHub Pages publishes every file in this repo.
import { Image } from 'imagescript';
import Frame from 'imagescript/v2/framebuffer.mjs';

const REF = 'ucnqhcxsomfelpgmruhb', BUCKET = 'sptd-spots';
const SIZES = [['m', 1080, 78], ['s', 480, 72]];   // keep in step with sptd-blur and saveSmallCopies in index.html
const dry = process.argv.includes('--dry');
// Asks for the key when it runs (typing is hidden), unless it's given in front as SUPABASE_SERVICE_ROLE_KEY=...
async function askKey() {
  process.stdout.write('Paste the secret key and press Enter (it won\'t show): ');
  return new Promise((done) => {
    let key = '';
    process.stdin.setRawMode?.(true); process.stdin.resume(); process.stdin.setEncoding('utf8');
    process.stdin.on('data', function on(ch) {
      if (ch === '\u0003') process.exit(1);   // Ctrl+C
      if (ch.includes('\r') || ch.includes('\n')) { key += ch.split(/[\r\n]/)[0];
        process.stdin.setRawMode?.(false); process.stdin.pause(); process.stdin.off('data', on); process.stdout.write('\n'); done(key.trim()); return; }
      key += ch;
    });
  });
}
const given = process.env.SUPABASE_SERVICE_ROLE_KEY;
const service = given && given !== 'PASTE_KEY_HERE' ? given.trim() : await askKey();
if (!service) { console.error('No key given'); process.exit(1); }
// Say what kind of key arrived (never the key itself), so a paste that went wrong is easy to spot
const kind = service.startsWith('sb_secret_') ? 'a secret key (sb_secret_...)' : service.startsWith('eyJ') ? 'a legacy key (eyJ...)'
  : service.startsWith('sb_publishable_') ? 'the PUBLISHABLE key, which can\'t do this: use the secret key' : `something else (${service.length} characters, starts "${service.slice(0, 4)}")`;
console.log(`Key received: ${kind}`);
if (!/^(sb_secret_|eyJ)/.test(service)) process.exit(1);

const STORAGE = `https://${REF}.supabase.co/storage/v1`;
// Works with either key: the legacy service_role key (eyJ...) or a newer secret key (sb_secret_...). Storage needs it in both headers
const auth = { Authorization: `Bearer ${service}`, apikey: service };

// Every photo in the bucket, folder by folder (spotter → spot → files)
async function list(prefix) {
  const out = [];
  for (let offset = 0; ; offset += 1000) {
    const r = await fetch(`${STORAGE}/object/list/${BUCKET}`, { method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix, limit: 1000, offset }) });
    if (!r.ok) throw new Error(`list ${prefix}: ${r.status} ${await r.text()}`);
    const page = await r.json();
    out.push(...page);
    if (page.length < 1000) return out;
  }
}
const names = new Set();
for (const user of await list('')) {
  if (user.id) continue;   // folders have no id
  for (const spot of await list(user.name + '/')) {
    if (spot.id) continue;
    for (const f of await list(`${user.name}/${spot.name}/`)) if (f.id) names.add(`${user.name}/${spot.name}/${f.name}`);
  }
}
const todo = [...names].filter((n) => /\/\d+\.jpg$/.test(n) && !(names.has(n.replace(/\.jpg$/, '.m.jpg')) && names.has(n.replace(/\.jpg$/, '.s.jpg'))));
console.log(`${todo.length} photos need smaller copies`);
if (dry) process.exit(0);

const shrink = (img, w, h) => {
  let f = new Frame(img.width, img.height, img.bitmap.slice());
  while (f.width >= w * 2) f = f.resize('linear', Math.round(f.width / 2), Math.round(f.height / 2));
  f = f.resize('cubic', w, h);
  const c = new Image(w, h); c.bitmap.set(f.u8); return c;
};
let done = 0, failed = 0;
for (const name of todo) {
  try {
    const r = await fetch(`${STORAGE}/object/${BUCKET}/${name}`, { headers: auth });
    if (!r.ok) throw new Error('download ' + r.status);
    const img = await Image.decode(new Uint8Array(await r.arrayBuffer()));
    for (const [size, px, q] of SIZES) {
      const k = Math.min(1, px / Math.max(img.width, img.height));
      const copy = k < 1 ? shrink(img, Math.round(img.width * k), Math.round(img.height * k)) : img;
      const up = await fetch(`${STORAGE}/object/${BUCKET}/${name.replace(/\.jpg$/, `.${size}.jpg`)}`, {
        method: 'POST', headers: { ...auth, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }, body: await copy.encodeJPEG(q) });
      if (!up.ok) throw new Error(`upload ${size} ${up.status} ${await up.text()}`);
    }
    done++;
    if (done % 10 === 0) console.log(`  ${done} of ${todo.length}`);
  } catch (e) { failed++; console.error(`  ${name}: ${e.message}`); }
}
console.log(`Done: ${done} made${failed ? `, ${failed} failed` : ''}`);
