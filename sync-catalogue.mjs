// Builds catalogue.json (the car and bike list Spotted uses) from the
// Carbonography Collection.
//
//   node sync-catalogue.mjs                       reads the live carbonography.co.uk list
//   node sync-catalogue.mjs ../carbonography/gallery/cars.json   reads a local copy
//
// Run it whenever cars are added to the Collection, then commit catalogue.json.
// Rows: [slug, make, model, variant, year, kind, image]
//   kind: "c" car, "b" bike, "t" race/track car
//   image: the Collection image file name when it isn't "<slug>.webp", else ""
import { readFile, writeFile } from 'node:fs/promises';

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
