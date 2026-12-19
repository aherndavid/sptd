// Builds catalogue.json (the car and bike list Spotted uses) from the
// Carbonography Collection.
//
//   node sync-catalogue.mjs                       reads the live carbonography.co.uk list
//   node sync-catalogue.mjs ../carbonography/gallery/cars.json   reads a local copy
//
// Run it whenever cars are added to the Collection, then commit catalogue.json and the facts/ folder.
// It also writes facts/<slug>.json: each car's full fact sheet plus the poster wording (big name, year line and
// three key facts), worked out with the Collection's own Instagram post code, so SPTD shows fact sheets itself.
// Rows: [slug, make, model, variant, year, kind, image]
//   kind: "c" car, "b" bike, "t" race/track car
//   image: the Collection image file name when it isn't "<slug>.webp", else ""
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import vm from 'node:vm';

const src = process.argv[2];
const cars = src
  ? JSON.parse(await readFile(src, 'utf8'))
  : await (await fetch('https://carbonography.co.uk/gallery/cars.json')).json();

const rows = cars
  .filter((c) => c.slug && c.make)
  .map((c) => {
    const img = (c.image || '').replace(/^images\//, '');
    return [
      c.slug,
      c.make,
      c.model || '',
      c.variant || '',
      c.year || '',
      c.kind === 'bike' ? 'b' : c.track ? 't' : 'c',
      img === `${c.slug}.webp` ? '' : img,
    ];
  })
  .sort((a, b) => (a[1] + a[2] + a[4]).localeCompare(b[1] + b[2] + b[4]));

await writeFile('catalogue.json', JSON.stringify({ updated: new Date().toISOString().slice(0, 10), rows }));
console.log(`catalogue.json: ${rows.length} entries (${rows.filter((r) => r[5] === 'b').length} bikes)`);

// ---------- Fact sheets ----------
// The poster wording comes from the Collection's admin/instagram/post.js, and the cut-out box from cutouts.json
const root = src ? resolve(dirname(src), '..') : null;
const get = async (path, json) => root ? (json ? JSON.parse(await readFile(resolve(root, path), 'utf8')) : readFile(resolve(root, path), 'utf8'))
  : (await fetch('https://carbonography.co.uk/' + path))[json ? 'json' : 'text']();
const ctx = { window: {} };
vm.runInNewContext(await get('admin/instagram/post.js'), ctx);
const post = ctx.window.CGPost;
const boxes = await get('admin/instagram/cutouts.json', true).catch(() => ({}));
await mkdir('facts', { recursive: true });
let written = 0;
for (const c of cars.filter((c) => c.slug && c.make)) {
  const n = post.names(c);
  const p = c.pricing;
  const out = {
    slug: c.slug, make: c.make, model: c.model || '', variant: c.variant || '', year: c.year || '', kind: c.kind === 'bike' ? 'bike' : 'car',
    image: (c.image || '').replace(/^images\//, ''), intro: c.intro || '', note: c.note || '', thisCar: c.thisCar || null,
    pricing: p ? { nowGBP: p.nowGBP || null, newGBP: p.newGBP || null, newYear: p.newYear || null, asOf: p.asOf || null } : null,
    sections: c.sections || [],
    poster: { make: n.make, model: n.model, sub: n.sub, facts: post.pick(post.facts(c)).map((f) => f.text) },
    box: boxes[c.slug] || null,
  };
  const file = `facts/${c.slug}.json`, text = JSON.stringify(out);
  if ((await readFile(file, 'utf8').catch(() => '')) !== text) { await writeFile(file, text); written++; }
}
console.log(`facts/: ${written} fact sheets written or updated`);
