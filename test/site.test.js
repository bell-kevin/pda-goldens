import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import sharp from 'sharp';
import { build } from '../build.js';
import { contact, dogs, litters, deposit } from '../content.js';
import { TO, letter, mailto } from '../src/apply.js';

const temp = () => mkdtempSync(join(tmpdir(), 'pda-'));
const empty = temp();
const make = async (changes = {}) => {
  const out = join(temp(), 'dist');
  await build({ out, photosFrom: empty, ...changes });
  const pages = Object.fromEntries(readdirSync(out).filter((f) => f.endsWith('.html')).map((f) => [f, readFileSync(join(out, f), 'utf8')]));
  return { out, pages };
};

test('every link and file on every page exists', async () => {
  const { out, pages } = await make();
  assert.deepEqual(Object.keys(pages).sort(), ['404.html', 'apply.html', 'dogs.html', 'index.html', 'puppies.html']);
  for (const [name, html] of Object.entries(pages)) {
    for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (/^(https:|tel:|mailto:|\/)/.test(link)) continue;
      const [path, hash] = link.split('#');
      const file = path.split('?')[0].replace(/^\.\/$/, 'index.html') || name;
      assert.ok(existsSync(join(out, file)), `${name} links to ${link}`);
      if (hash) assert.match(pages[file], new RegExp(`id="${hash}"`), `${name} links to ${link}`);
    }
    assert.equal(html.match(/<h1/g).length, 1, name);
    assert.ok(!/\u2014|undefined|\[object/.test(html), name);
    assert.match(html, /tel:\+18014580261/);
  }
});

test('the site stays out of search engines until it is listed', async () => {
  const hidden = await make({ listed: false });
  for (const [name, html] of Object.entries(hidden.pages)) assert.match(html, /name="robots" content="noindex"/, name);
  const listed = await make({ listed: true });
  for (const [name, html] of Object.entries(listed.pages)) assert.equal(/noindex/.test(html), name === '404.html', name);
});

test('litters, prices and the deposit show only once they are filled in', async () => {
  const none = await make({ litters: [], deposit: '' });
  for (const html of Object.values(none.pages)) assert.ok(!/\$(?!25 per day)\d|September 2025/.test(html));
  assert.match(none.pages['index.html'], /current and upcoming litters/);
  const some = await make({ litters: [{ parents: 'Ann & Bob', when: 'Expected in March', price: '$1' }], deposit: '$2' });
  for (const page of ['index.html', 'puppies.html']) assert.match(some.pages[page], /Ann &amp; Bob.*Expected in March.*\$1/);
  assert.match(some.pages['puppies.html'], /The deposit is \$2/);
  assert.ok(Array.isArray(litters) && typeof deposit === 'string');
});

test('social links show only once their addresses are filled in', async () => {
  const none = await make({ contact: { ...contact, facebook: '', instagram: '' } });
  assert.ok(!/>Facebook<|>Instagram</.test(none.pages['index.html']));
  const some = await make({ contact: { ...contact, facebook: 'https://example.com/f' } });
  assert.match(some.pages['index.html'], /<a href="https:\/\/example\.com\/f">Facebook</);
});

test('photos are placed by name, shrunk, and lose their hidden details', async () => {
  const photosFrom = temp();
  const photo = (file, width = 2400, height = 1800) => sharp({ create: { width, height, channels: 3, background: '#c93' } })
    .withExif({ IFD0: { Copyright: 'secret' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '41/1 18/1 0/1' } }).jpeg().toFile(join(photosFrom, file));
  await photo('molly.jpg');
  await photo('home.jpg');
  await photo('gallery-kona-in-the-snow.jpg', 900, 1200);
  const { out, pages } = await make({ photosFrom });
  assert.match(pages['dogs.html'], /photos\/molly-960\.webp 960w/);
  assert.match(pages['index.html'], /photos\/home\.jpg/);
  assert.match(pages['index.html'], /href="gallery\.html"/);
  assert.match(pages['gallery.html'], /alt="Kona in the snow"/);
  for (const file of readdirSync(join(out, 'photos'))) {
    assert.equal((await sharp(join(out, 'photos', file)).metadata()).exif, undefined, file);
    assert.ok(statSync(join(out, 'photos', file)).size > 0);
  }
});

test('a photo with an unknown name stops the build and says what to do', async () => {
  const photosFrom = temp();
  await sharp({ create: { width: 10, height: 10, channels: 3, background: '#c93' } }).jpeg().toFile(join(photosFrom, 'IMG_1.jpg'));
  await assert.rejects(make({ photosFrom }), /start the name with home, gallery- or a dog's name/);
});

test('the application becomes an email with every answer in it', () => {
  assert.equal(TO, contact.email);
  const mail = letter({ first: ' Zoë', last: "O'Neil & Sons ", email: 'z@example.com', phone: '', address: '1 A St #2\nOgden', gender: 'Either', plan: 'family pet, 100%', home: 'Two kids\r\nOne cat? Yes + a yard' });
  assert.equal(mail.subject, "Puppy application from Zoë O'Neil & Sons");
  const url = new URL(mailto(mail));
  assert.equal(url.protocol, 'mailto:');
  assert.equal(url.pathname, contact.email);
  const query = Object.fromEntries(mailto(mail).split('?')[1].split('&').map((p) => p.split('=').map(decodeURIComponent)));
  assert.equal(query.subject, mail.subject);
  assert.equal(query.body.replace(/\r\n/g, '\n'), mail.body);
  for (const words of ['z@example.com', 'Phone: Not given', '1 A St #2, Ogden', 'Either', 'family pet, 100%', 'Two kids\nOne cat? Yes + a yard']) assert.ok(mail.body.includes(words), words);
});

test('every dog has a name, an AKC year and words', () => {
  for (const dog of dogs) assert.ok(dog.id && dog.name && dog.registered && dog.akc && dog.about.length, dog.id);
});
