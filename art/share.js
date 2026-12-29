// Makes the pictures that other apps show: the share preview and the PNG icons.
// Needs the Figtree and Hedvig Letters Serif fonts installed on the computer.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const at = (file) => new URL(`../assets/${file}`, import.meta.url).pathname;
for (const size of [48, 180]) await sharp(at('icon.svg'), { density: 144 }).resize(size).png().toFile(at(`icon-${size}.png`));

const scene = await sharp(readFileSync(at('scene.svg')), { density: 72 }).resize(1200, 675).extract({ left: 0, top: 45, width: 1200, height: 630 }).png().toBuffer();
const dogs = await sharp(at('dogs.svg'), { density: 110 }).resize({ height: 320 }).png().toBuffer();
const words = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<g fill="#16362e" font-family="Hedvig Letters Serif"><text x="70" y="150" font-size="96">PDA Goldens</text></g>
<g fill="#16362e" font-family="Figtree" font-weight="600"><text x="74" y="212" font-size="34">Golden Retrievers in North Ogden, Utah</text></g></svg>`);
await sharp(scene).composite([{ input: dogs, left: 710, top: 288 }, { input: words }]).jpeg({ quality: 86, mozjpeg: true }).toFile(at('share.jpg'));
