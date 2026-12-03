// Writes src/data/lastmod.json: the date each sitemap page's content last changed, for <lastmod>.
//
//   node tools/sitemap/lastmod.mjs
//
// Run it after changing a project or a page, and commit the result with the change.
//
// Why a committed file and not git at build time: Vercel doesn't document how much history a build's clone has, and
// with only the latest commit every page would get the deploy date. That is the one wrong answer that matters, since
// Google stops trusting a lastmod that always says "today". A file computed here, from full history, is right
// wherever the site is built.
//
// A project page's date is the last change to *its own entry* in src/data/projects.json, not to the file, so editing
// one project doesn't re-date the other 25. Uncommitted edits count as today, so running this before committing a
// change gives that change today's date.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const REGISTER = 'src/data/projects.json';
const PAGES = { '/': 'src/pages/index.astro', '/projects': 'src/pages/projects/index.astro', '/contact': 'src/pages/contact.astro' };
const OUT = 'src/data/lastmod.json';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const today = new Date().toISOString().slice(0, 10);
const dirty = (file) => git('status', '--porcelain', '--', file) !== '';
const latest = (...dates) => dates.filter(Boolean).sort().at(-1);

// The register at a commit, keyed by project id. Early commits may differ in shape, so accept an array or an object.
function register(rev) {
  let text;
  // Before its first commit the register didn't exist: that's an empty register, not an error, so git's complaint is
  // kept off the console here (and only here).
  try {
    text = rev ? execFileSync('git', ['show', `${rev}:${REGISTER}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      : readFileSync(REGISTER, 'utf8');
  } catch { return {}; }
  const data = JSON.parse(text);
  return Array.isArray(data) ? Object.fromEntries(data.map((p) => [p.id, p])) : data;
}

// Walk the register's history newest first; a project's date is the first (newest) revision where its entry differs
// from the one before. The working tree goes first, as today, when it has uncommitted changes.
const revisions = git('log', '--format=%H %cs', '--', REGISTER).split('\n').filter(Boolean).map((l) => l.split(' '));
if (dirty(REGISTER)) revisions.unshift([null, today]);
const projectDate = {};
for (const [rev, date] of revisions) {
  const now = register(rev), before = register(rev ? `${rev}^` : 'HEAD');
  for (const id of Object.keys(now)) {
    if (!projectDate[id] && JSON.stringify(now[id]) !== JSON.stringify(before[id])) projectDate[id] = date;
  }
}

const fileDate = (file) => (dirty(file) ? today : git('log', '-1', '--format=%cs', '--', file));
const current = register(null);
const anyProject = latest(...Object.keys(current).map((id) => projectDate[id]));
const featured = latest(...Object.keys(current).filter((id) => current[id].featured).map((id) => projectDate[id]));

const out = {
  // The home page shows the featured projects; the register lists every project.
  '/': latest(fileDate(PAGES['/']), featured),
  '/projects': latest(fileDate(PAGES['/projects']), anyProject),
  '/contact': fileDate(PAGES['/contact']),
  ...Object.fromEntries(Object.keys(current).sort().map((id) => [`/projects/${id}`, projectDate[id]])),
};

const missing = Object.entries(out).filter(([, d]) => !d).map(([p]) => p);
if (missing.length) console.warn(`no date found (left out of the sitemap's lastmod): ${missing.join(', ')}`);
writeFileSync(OUT, `${JSON.stringify(out, null, 2)}\n`);
console.log(`${OUT}: ${Object.values(out).filter(Boolean).length} dated pages`);
