// Run after adding or changing an app in functions/: node scripts/check-proxies.mjs
// Each one may only fetch from its own addresses, whatever path it is given.
import fs from 'node:fs';
const root = new URL('../functions/', import.meta.url), bad = []; let n = 0;
for (const app of fs.readdirSync(root)) {
  const file = new URL(`${app}/[[path]].js`, root); if (!fs.existsSync(file)) continue;
  const code = fs.readFileSync(file, 'utf8'); if (!/_ORIGIN = "/.test(code)) continue; n++;
  const own = new Set([...code.matchAll(/_ORIGIN = "([^"]+)"/g)].map(m => new URL(m[1]).origin)), { onRequest } = await import('data:text/javascript,' + encodeURIComponent(code));
  let seen = []; globalThis.fetch = async u => { seen.push(new URL(u)); return new Response('', { status: 404 }); };
  const ask = async path => { seen = []; await onRequest({ request: new Request(`https://toolbox.test/${app}${path}`), env: {} }); return seen; };
  for (const path of ['//other.test/x', '///other.test/x', '/\\other.test/x', '//u@other.test/x?y=1', '/%2f/other.test/x']) for (const u of await ask(path)) if (!own.has(u.origin)) bad.push(`${app}${path} went to ${u.origin}`);
  const [ok] = await ask('/a/b.js?v=2'), [home] = await ask('/');
  if (ok?.pathname + ok?.search !== '/a/b.js?v=2' || home?.pathname !== '/') bad.push(`${app} no longer passes ordinary paths through`);
}
console.log(bad.length ? bad.join('\n') : `${n} apps only fetch from their own addresses`);
process.exitCode = bad.length ? 1 : 0;
