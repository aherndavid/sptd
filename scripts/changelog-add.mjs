// Adds one line to SPTD's private build log (the Build log in the admin panel, table sptd_changelog):
//   npm run log -- "1.2.0" "Site" "What changed, in plain English" "Optional details"
// Dated today (UK), with the latest commit's short hash. Uses the Supabase command line's own sign-in from this Mac's
// keychain (run `npx supabase login` if it has run out). Nothing is written to the repo: GitHub Pages would publish it.
import { execFileSync } from 'node:child_process';

const [version, area, summary, details] = process.argv.slice(2).map((s) => (s || '').trim());
if (!version || !area || !summary) { console.error('Use: npm run log -- "<version>" "<area>" "<summary>" "<details, optional>"'); process.exit(1); }
const run = (cmd, ...args) => execFileSync(cmd, args, { encoding: 'utf8' }).trim();
let token = run('security', 'find-generic-password', '-s', 'Supabase CLI', '-w');
if (token.startsWith('go-keyring-base64:')) token = Buffer.from(token.slice(18), 'base64').toString();

const q = (v) => (v ? `'${v.replace(/'/g, "''")}'` : 'null');
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
const query = `insert into public.sptd_changelog (version, released_on, area, summary, details, commit)
  values (${[version.replace(/^v(?=\d)/i, ''), today, area, summary, details, run('git', 'rev-parse', '--short=8', 'HEAD')].map(q).join(', ')})
  on conflict (version, summary) do nothing returning id`;
const r = await fetch('https://api.supabase.com/v1/projects/ucnqhcxsomfelpgmruhb/database/query', {
  method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ query }) });
const out = await r.json().catch(() => null);
if (!r.ok) { console.error('Not added:', out?.message || r.status); process.exit(1); }
console.log(out.length ? `Added to the build log: ${version} · ${area} · ${summary}` : 'Already in the build log.');
