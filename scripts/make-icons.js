// Render the Biyolista app icon (viola body glyph) to public/favicon.svg and PNGs for PWA / Electron / Android / itch. Run: npm run icons
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// viola body (two bouts, waist, f-holes), scroll on top, bridge; amber wood on a dark tile. Large sizes also carry the name.
const body = `<g transform="rotate(-18 32 36)">
    <rect x="30" y="3" width="4" height="17" rx="1.5" fill="#7c2d12"/><circle cx="32" cy="3.6" r="2.6" fill="#7c2d12"/>
    <path d="M32 17c-5.4 0-9.4 3.4-9.4 8.2 0 2.6 1.2 4.6 3 5.8-2 1.4-3.2 3.6-3.2 6.4 0 4.4 3.4 7.6 9.6 7.6s9.6-3.2 9.6-7.6c0-2.8-1.2-5-3.2-6.4 1.8-1.2 3-3.2 3-5.8 0-4.8-4-8.2-9.4-8.2z" fill="url(#g)"/>
    <g stroke="#0b1020" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M26.6 31.4q1.7 2.4.2 5.4M37.4 31.4q-1.7 2.4-.2 5.4"/></g>
    <rect x="27.6" y="38.6" width="8.8" height="2" rx="1" fill="#0b1020" opacity=".85"/>
    <g stroke="#0b1020" stroke-width=".7" opacity=".7"><line x1="30.4" x2="30.4" y1="18" y2="40"/><line x1="31.5" x2="31.5" y1="18" y2="40"/><line x1="32.6" x2="32.6" y1="18" y2="40"/><line x1="33.7" x2="33.7" y1="18" y2="40"/></g>
  </g>`;
const defs = '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/></linearGradient></defs>';
const mk = (named) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${defs}<rect width="64" height="64" rx="14" fill="#070b16"/>${named ? `<g transform="translate(0 -4)">${body}</g><text x="32" y="60" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="700" font-size="7.2" fill="#fde68a">Biyolista</text>` : body}</svg>`;
fs.writeFileSync(path.join(root, 'public', 'favicon.svg'), mk(false));
const out = path.join(root, 'public', 'icons'); fs.mkdirSync(out, { recursive: true });
for (const s of [16, 32, 48, 64, 128, 180, 192, 256, 512, 1024]) await sharp(Buffer.from(mk(s >= 192)), { density: 384 }).resize(s, s).png().toFile(path.join(out, `icon-${s}.png`));
import pngToIco from 'png-to-ico';
fs.mkdirSync(path.join(root, 'build'), { recursive: true });
fs.writeFileSync(path.join(root, 'build', 'icon.ico'), await pngToIco([16, 32, 48, 64, 128, 256].map((s) => path.join(out, `icon-${s}.png`))));
console.log('icons written to public/icons and build/icon.ico');
