// Run by `npm run build`. Adds the version from package.json to the stylesheet and script links (styles.css?v=1.33.1), so
// browsers fetch the new files with each release instead of using a saved copy with the new page.
import { readFileSync, writeFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
for (const f of ['index.html', 'terms.html', 'privacy.html', 'cookies.html', 'returns.html']) {
  const s = readFileSync(f, 'utf8');
  const out = s.replace(/((?:href|src)="\/?(?:styles\.css|legal\.css|analytics\.js|Assets\/sptd-logo\.webp|favicon\.ico|apple-touch-icon\.png|android-chrome-192x192\.png|icons\/favicon-\d+x\d+\.png))(?:\?v=[\d.]+)?"/g, `$1?v=${version}"`);
  if (out !== s) writeFileSync(f, out);
}
console.log('Stamped links with v' + version);
