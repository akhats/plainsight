// Assembles the packaged app in build/app and the icon in build/icon.png.
// Run from anywhere after `npm install` in this folder: node prepare.mjs
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const nm = p => path.join(here, 'node_modules', p);
const out = path.join(here, 'build');
const app = path.join(out, 'app');
const v = path.join(app, 'vendor');

rmSync(out, { recursive: true, force: true });
mkdirSync(path.join(v, 'katex'), { recursive: true });
mkdirSync(path.join(v, 'fonts'), { recursive: true });

// Libraries
cpSync(nm('marked/marked.min.js'), path.join(v, 'marked.min.js'));
cpSync(nm('dompurify/dist/purify.min.js'), path.join(v, 'purify.min.js'));
cpSync(nm('@highlightjs/cdn-assets/highlight.min.js'), path.join(v, 'highlight.min.js'));
cpSync(nm('katex/dist/katex.min.js'), path.join(v, 'katex', 'katex.min.js'));
cpSync(nm('katex/dist/katex.min.css'), path.join(v, 'katex', 'katex.min.css'));
cpSync(nm('katex/dist/fonts'), path.join(v, 'katex', 'fonts'), { recursive: true, filter: s => !/\.(ttf|woff)$/.test(s) });

// Fonts
const specs = { literata: ['400', '600', '700', '400-italic'], inter: ['400', '500', '600'], 'jetbrains-mono': ['400', '500'] };
let css = '';
for (const [p, weights] of Object.entries(specs)) {
  mkdirSync(path.join(v, 'fonts', p, 'files'), { recursive: true });
  for (const w of weights) css += readFileSync(nm(`@fontsource/${p}/${w}.css`), 'utf8').replaceAll('./files/', `./${p}/files/`);
}
writeFileSync(path.join(v, 'fonts', 'fonts.css'), css);
const used = new Set();
for (const m of css.matchAll(/\.\/([a-z-]+)\/files\/([^)]+\.woff2)/g)) {
  if (used.has(m[0])) continue;
  used.add(m[0]);
  cpSync(nm(`@fontsource/${m[1]}/files/${m[2]}`), path.join(v, 'fonts', m[1], 'files', m[2]));
}

// Page, main process and metadata
execFileSync(process.platform === 'win32' ? 'python' : 'python3',
  [path.join(here, 'make-page.py'), path.join(here, '..', 'index.html'), path.join(app, 'index.html')], { stdio: 'inherit' });
cpSync(path.join(here, 'main.js'), path.join(app, 'main.js'));
cpSync(path.join(here, 'preload.js'), path.join(app, 'preload.js'));
const pkg = JSON.parse(readFileSync(path.join(here, 'package.json'), 'utf8'));
const { name, productName, version, description, main, desktopName, author, license, homepage } = pkg;
writeFileSync(path.join(app, 'package.json'), JSON.stringify({ name, productName, version, description, main, desktopName, author, license, homepage }, null, 2) + '\n');

// Icon
const { Resvg } = await import('@resvg/resvg-js');
const png = new Resvg(readFileSync(path.join(here, 'icon.svg')), { fitTo: { mode: 'width', value: 1024 } }).render().asPng();
writeFileSync(path.join(out, 'icon.png'), png);
writeFileSync(path.join(app, 'icon.png'), png);
console.log('Prepared', app);
