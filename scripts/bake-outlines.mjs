// Makes public/assets/tk/s<N>.webp: the outline of each cut-out person, blurred a little (red) and a lot (green).
// The 3D stage shades and shadows people with it. Run again after changing a p<N>.webp or its line in FIG:
//   node scripts/bake-outlines.mjs
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const dir = new URL('../public/assets/tk/', import.meta.url).pathname;
const source = await readFile(new URL('../lib/site/stage.js', import.meta.url), 'utf8');
const PAD = 0.7; // as in stage.js
const Q = 44;

const pass = (a, r, n, step, lines, stride) => {
  const o = new Float32Array(a.length);
  for (let l = 0; l < lines; l++) {
    const at = l * stride;
    let v = 0;
    for (let i = 0; i <= r && i < n; i++) v += a[at + i * step];
    for (let i = 0; i < n; i++) {
      o[at + i * step] = v / (2 * r + 1);
      v += (i + r + 1 < n ? a[at + (i + r + 1) * step] : 0) - (i - r >= 0 ? a[at + (i - r) * step] : 0);
    }
  }
  return o;
};

const lines = source.match(/const FIG = \{([\s\S]*?)\n {2}\};/)[1].matchAll(/(\d+): \[(\d+), (\d+), \d+, \d+, (\d+)/g);
for (const [, id, w, h, p] of lines) {
  const W = Math.round((w / p + 2 * PAD) * Q);
  const H = Math.round((h / p + 2 * PAD) * Q);
  const iw = Math.round((w / p) * Q);
  const ih = Math.round((h / p) * Q);
  const left = Math.round(PAD * Q);
  const alpha = await sharp(`${dir}p${id}.webp`)
    .ensureAlpha()
    .extractChannel('alpha')
    .resize(iw, ih, { fit: 'fill' })
    .raw()
    .toBuffer();
  const flat = new Float32Array(W * H);
  for (let y = 0; y < ih; y++)
    for (let x = 0; x < iw; x++) if (x + left < W && y + left < H) flat[(y + left) * W + x + left] = alpha[y * iw + x];
  const blur = (a, r) => {
    for (let i = 0; i < 3; i++) a = pass(pass(a, r, W, 1, H, W), r, H, W, W, 1);
    return a;
  };
  const [tight, wide] = [blur(flat, 2), blur(flat, 7)];
  const out = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    out[i * 3] = tight[i];
    out[i * 3 + 1] = wide[i];
  }
  const { size } = await sharp(out, { raw: { width: W, height: H, channels: 3 } })
    .webp({ lossless: true, effort: 6 })
    .toFile(`${dir}s${id}.webp`);
  console.log(id, `${W}x${H}`, size);
}
