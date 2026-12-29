// Builds the site into dist/. Run it with `npm run build`.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as content from './content.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const read = (file) => readFileSync(join(root, file), 'utf8');

// Photos are matched by the start of their file name: molly.jpg is Molly's.
async function preparePhotos(from, to, dogs) {
  const found = { home: null, dogs: {}, gallery: [] };
  const names = existsSync(from) ? readdirSync(from).filter((f) => !f.startsWith('.') && !f.endsWith('.md')).sort() : [];
  for (const file of names) {
    const base = file.slice(0, -extname(file).length).toLowerCase();
    const dog = dogs.find((d) => base === d.id || base.startsWith(`${d.id}-`));
    const kind = dog ? 'dog' : /^home(-|$)/.test(base) ? 'home' : /^gallery-/.test(base) ? 'gallery' : null;
    if (!kind) throw new Error(`photos/${file}: start the name with home, gallery- or a dog's name (${dogs.map((d) => d.id).join(', ')}).`);
    if (!/\.(jpe?g|png|webp|avif)$/i.test(file)) throw new Error(`photos/${file}: please save it as a JPG or PNG first.`);

    // rotate() turns the picture the right way up. Saving again drops the
    // hidden details a phone adds, such as where the photo was taken.
    const source = sharp(join(from, file)).rotate();
    const { width: w, height: h, orientation = 1 } = await sharp(join(from, file)).metadata();
    const [width, height] = orientation > 4 ? [h, w] : [w, h];
    const id = base.replace(/[^a-z0-9]+/g, '-');
    const sizes = [...new Set([480, 960, 1600].map((s) => Math.min(s, width)))];
    mkdirSync(to, { recursive: true });
    for (const size of sizes) {
      await source.clone().resize(size).webp({ quality: 78 }).toFile(join(to, `${id}-${size}.webp`));
      if (size === sizes.at(-1)) await source.clone().resize(size).jpeg({ quality: 80, mozjpeg: true }).toFile(join(to, `${id}.jpg`));
    }
    const words = base.replace(/^gallery-/, '').replace(/[-_]+/g, ' ').trim();
    const alt = dog ? `${dog.name}, a Golden Retriever at ${content.contact.name}` : kind === 'home' ? `The Golden Retrievers at ${content.contact.name}` : /[a-z]{3}/.test(words) ? words[0].toUpperCase() + words.slice(1) : `A Golden Retriever at ${content.contact.name}`;
    const photo = { id, sizes, width, height, alt };
    if (dog) found.dogs[dog.id] ??= photo;
    else if (kind === 'home') found.home ??= photo;
    else found.gallery.push(photo);
  }
  return found;
}

export async function build({ out = join(root, 'dist'), photosFrom = join(root, 'photos'), ...changes } = {}) {
  const { contact, litters, deposit, dogs, listed, address } = { ...content, ...changes };
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const photos = await preparePhotos(photosFrom, join(out, 'photos'), dogs);

  const version = createHash('sha256').update(read('src/style.css')).update(read('src/apply.js')).digest('hex').slice(0, 8);
  const tel = `tel:+1${contact.phone.replace(/\D/g, '')}`;
  const mail = `mailto:${contact.email}`;

  const picture = (p, sizes, eager) => `<picture><source type="image/webp" srcset="${p.sizes.map((s) => `photos/${p.id}-${s}.webp ${s}w`).join(', ')}" sizes="${sizes}"><img src="photos/${p.id}.jpg" width="${p.width}" height="${p.height}" alt="${esc(p.alt)}"${eager ? '' : ' loading="lazy"'}></picture>`;
  const call = (cls) => `<a class="btn ${cls}" href="${tel}">Call ${contact.phone}</a>`;
  const write = (cls) => `<a class="btn ${cls}" href="${mail}">Email us</a>`;
  const apply = (cls, words = 'Start a puppy application') => `<a class="btn ${cls}" href="apply.html">${words}</a>`;

  const nav = [
    ['./', 'Home'],
    ['dogs.html', 'Our dogs'],
    ['puppies.html', 'Puppies'],
    ...(photos.gallery.length ? [['gallery.html', 'Gallery']] : []),
    ['apply.html', 'Apply'],
  ];

  const page = ({ file, title, description, body, script = '', cls = '' }) => {
    const here = file === 'index.html' ? './' : file;
    const url = address + (file === 'index.html' ? '' : file);
    const missing = file === '404.html';
    const card = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: contact.name,
      description: 'Golden Retriever breeder in North Ogden, Utah',
      url: address,
      image: `${address}share.jpg`,
      telephone: `+1-${contact.phone}`,
      email: contact.email,
      address: { '@type': 'PostalAddress', addressLocality: 'North Ogden', addressRegion: 'UT', addressCountry: 'US' },
      ...(contact.facebook || contact.instagram ? { sameAs: [contact.facebook, contact.instagram].filter(Boolean) } : {}),
    };
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${missing ? `<base href="${new URL(address).pathname}">` : `<link rel="canonical" href="${url}">`}
${missing || !listed ? '<meta name="robots" content="noindex">' : ''}
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="color-scheme" content="only light">
<meta name="theme-color" content="#dbe9e7">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${contact.name}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${address}share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${contact.name}, ${contact.town}. A drawing of a golden retriever and a puppy looking out at the mountains.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="icon" href="icon-48.png" type="image/png" sizes="48x48">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="preload" href="fonts/hedvig.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/figtree.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="style.css?${version}">
${file === 'index.html' ? `<script type="application/ld+json">${JSON.stringify(card).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body class="${cls}">
<a class="skip" href="#main">Skip to the page</a>
<header>
<a class="brand" href="./"><img src="icon.svg" width="44" height="44" alt=""><span>${contact.name}</span></a>
<nav aria-label="Main"><ul>${nav.map(([href, words]) => `<li><a href="${href}"${href === here ? ' aria-current="page"' : ''}>${words}</a></li>`).join('')}</ul></nav>
</header>
<main id="main" tabindex="-1">
${body}
</main>
<footer>
<div class="wrap foot">
<div><p class="foot-name">${contact.name}</p><p>Golden Retrievers in ${contact.town}</p></div>
<address>
<p><a href="${tel}">${contact.phone}</a></p>
<p><a href="${mail}">${contact.email}</a></p>
${contact.facebook ? `<p><a href="${esc(contact.facebook)}">Facebook</a></p>` : ''}${contact.instagram ? `<p><a href="${esc(contact.instagram)}">Instagram</a></p>` : ''}
</address>
<p class="copyright">&copy; ${new Date().getUTCFullYear()} ${contact.name}</p>
</div>
</footer>
<nav class="reach" aria-label="Get in touch"><a href="${tel}">Call</a><a href="${mail}">Email</a><a class="main" href="apply.html"${here === 'apply.html' ? ' aria-current="page"' : ''}>Apply</a></nav>
${script}</body>
</html>
`;
    writeFileSync(join(out, file), html.replace(/\n{2,}/g, '\n'));
  };

  const litterCards = litters.length
    ? `<ul class="litters">${litters.map((l) => `<li><h3>${esc(l.parents)}</h3>${l.when ? `<p>${esc(l.when)}</p>` : ''}${l.price ? `<p class="price">${esc(l.price)}</p>` : ''}</li>`).join('')}</ul>`
    : '';
  const litterWords = litters.length ? 'Contact us to hear more about these puppies.' : 'Please contact us about current and upcoming litters.';
  const litterNews = litters.length ? litterWords : 'Please contact us to find out what is available now and what is planned.';

  const node = (dog, children = '') => `<li><a href="dogs.html#${dog.id}"><b>${dog.name}</b><span>AKC ${dog.akc}</span>${dog.father ? `<span>Father: ${dog.father}</span>` : ''}</a>${children && `<ul>${children}</ul>`}</li>`;
  const by = (id, father) => ({ ...dogs.find((d) => d.id === id), father });

  page({
    file: 'index.html',
    cls: 'home',
    title: `${contact.name} | Golden Retriever breeder in ${contact.town}`,
    description: `Beautiful, healthy and well-rounded Golden Retrievers, raised as part of the family in ${contact.town}. Call ${contact.phone} about current and upcoming litters.`,
    body: `<section class="hero">
<img class="scene" src="scene.svg" alt="" width="1600" height="900">
<div class="wrap">
<p class="slogan">Go for the gold!</p>
<h1>Golden Retrievers raised as part of the family</h1>
<p class="lead">Beautiful, healthy and well-rounded puppies in ${contact.town}.</p>
<p class="actions">${apply('gold')}${call('plain')}</p>
</div>
<img class="dogs" src="dogs.svg" alt="Drawing of a golden retriever and a puppy sitting side by side, looking out at the mountains" width="700" height="520">
</section>
<section class="pine" aria-labelledby="litters">
<div class="wrap split">
<div><h2 id="litters">Current and upcoming litters</h2><p class="lead">${litterNews}</p>${litterCards}</div>
<p class="actions">${call('gold')}${write('line')}</p>
</div>
</section>
<section aria-labelledby="about">
<div class="wrap about${photos.home ? ' with-photo' : ''}">
<div class="about-words">
<h2 id="about">About us</h2>
<p class="big">We understand that adding a puppy to your life is a big decision, and we always put our puppies' health and happiness first.</p>
<p>At PDA Goldens, we pride ourselves on raising beautiful, healthy and well-rounded Golden Retrievers that will be the perfect addition for your family. Our dogs are part of the family, and we make sure they get the best care possible, along with DNA and OFA testing.</p>
</div>
${photos.home ? `<figure>${picture(photos.home, '(min-width: 900px) 45vw, 92vw')}</figure>` : ''}
<div class="story">
<h2>Our story</h2>
<p>We fell in love with Golden Retrievers when our children were young, and we quickly realized what a wonderful addition they were to our family. Golden Retrievers are the most loyal, versatile and good-natured dogs you will ever own.</p>
<p>We began breeding Goldens in 2018 in Hooper, Utah, just north of Salt Lake City. We had a small farm, and enjoyed breeding horses and goats for many years. We have since moved to North Ogden, where we are closer to hiking trails and rivers, so that we can enjoy more time with our dogs.</p>
<p>We have made every effort to provide our clients with beautiful, healthy and happy puppies that they will enjoy for many years to come.</p>
</div>
</div>
</section>
<section class="sky" aria-labelledby="tree">
<div class="wrap">
<div class="intro"><h2 id="tree">Three generations of our own Goldens</h2>
<p>Ruby is the Golden that started it all. Kona and Molly are her daughters, and Kerley is Kona's.</p></div>
<ul class="tree">${node(by('ruby'), node(by('kona', 'Haven'), node(by('kerley', 'Charlie'))) + node(by('molly', 'Charlie')))}</ul>
<p><a class="more" href="dogs.html">Meet all four</a></p>
</div>
</section>
<section aria-labelledby="ready-to-go">
<div class="wrap split top">
<div class="intro"><h2 id="ready-to-go">Before your puppy goes home</h2>
<p>Puppies go home at 7 to 8 weeks of age, with a puppy pack that includes a blanket with Momma's scent.</p>
<p><a class="more" href="puppies.html">How buying a puppy works</a></p></div>
<ul class="ticks"><li>6-week vet check</li><li>First set of vaccinations</li><li>Microchip</li><li>Dewormed at 2, 4 and 6 weeks</li><li>Temperament testing</li></ul>
</div>
</section>
<section class="golden">
<figure class="wrap quote"><blockquote>Dogs are not our whole life, but they make our lives whole.</blockquote><figcaption>Roger Caras</figcaption></figure>
</section>`,
  });

  const profile = (level) => (dog) => {
    const facts = [['Registered name', dog.registered], dog.parents && ['Parents', dog.parents], ['AKC', dog.akc], dog.testing && ['Health', dog.testing]].filter(Boolean);
    const photo = photos.dogs[dog.id];
    return `<article id="${dog.id}" class="dog${photo ? ' with-photo' : ''}" aria-labelledby="${dog.id}-name">
${photo ? `<figure>${picture(photo, '(min-width: 900px) 40vw, 92vw')}</figure>` : ''}
<div class="dog-facts"><h${level} class="dog-name" id="${dog.id}-name">${dog.name}</h${level}>
<dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>
<div class="dog-words">${dog.about.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
</article>`;
  };

  page({
    file: 'dogs.html',
    title: `Our dogs | ${contact.name}, ${contact.town}`,
    description: 'Meet Molly, Kerley, Kona and Ruby, the Golden Retrievers of PDA Goldens. Health tested, well loved and part of the family.',
    body: `<div class="wrap title"><h1>Our golden girls</h1>
<p class="lead">Meet our beautiful four-legged matriarchs. They are all health tested, well loved and completely vaccinated.</p></div>
<div class="wrap girls">${dogs.filter((d) => !d.retired).map(profile(2)).join('\n')}</div>
<section class="sky" aria-labelledby="retired"><div class="wrap girls"><h2 id="retired">Retired from breeding</h2>
${dogs.filter((d) => d.retired).map(profile(3)).join('\n')}</div></section>
<section class="pine"><div class="wrap split"><div><h2>Hoping for one of their puppies?</h2><p class="lead">${litterWords}</p></div><p class="actions">${apply('gold')}${call('line')}</p></div></section>`,
  });

  page({
    file: 'puppies.html',
    title: `Puppies and purchasing | ${contact.name}, ${contact.town}`,
    description: 'How to buy a Golden Retriever puppy from PDA Goldens in North Ogden, Utah: the application, the deposit, choosing your puppy and what goes home with it.',
    body: `<div class="wrap title"><h1>Puppies and purchasing</h1>
<p class="lead">${litterWords}</p>${litterCards}
<p class="actions">${apply('gold')}${call('edge')}</p></div>
<section class="sky" aria-labelledby="how"><div class="wrap">
<h2 id="how">How it works</h2>
<ol class="steps">
<li><h3>Apply</h3><p>Fill out the <a href="apply.html">puppy application</a> and send it to us.</p></li>
<li><h3>Save your spot</h3><p>After reviewing your application, we will send an email with information on sending your deposit to secure your spot.</p></li>
<li><h3>Choose your puppy</h3><p>Puppy selection comes after the 6-week vet check, vaccinations and temperament testing. The order is based on when deposits were received.</p></li>
<li><h3>Pay the rest</h3><p>Your deposit is applied to the total cost. The remaining amount is due 3 days before pick-up, unless you are paying in cash.</p></li>
<li><h3>Take your puppy home</h3><p>Puppies go home at 7 to 8 weeks of age. An additional fee of $25 per day is applied after 8 weeks.</p></li>
</ol></div></section>
<section aria-labelledby="comes-with"><div class="wrap">
<h2 id="comes-with">What comes with your puppy</h2>
<div class="columns">
<div><h3>Care before going home</h3><ul class="ticks"><li>6-week vet check</li><li>First set of vaccinations</li><li>Microchip</li><li>3 dewormings, at 2, 4 and 6 weeks</li><li>ENS (early neurological stimulation) socialization</li><li>Temperament testing</li></ul></div>
<div><h3>The puppy pack</h3><ul class="ticks"><li>AKC certificate (limited registration)</li><li>Blanket with Momma's scent</li><li>Bag of puppy food</li><li>Toy</li><li>Health record</li></ul></div>
</div></div></section>
<section class="golden" aria-labelledby="cost"><div class="wrap columns">
<div><h2 id="cost">Cost and deposit</h2>
<p class="big">${deposit ? `The deposit is ${esc(deposit)}, with limited registration.` : 'Prices are set for each litter. Ask us for the current price and deposit.'}</p>
<p class="actions">${call('pine-btn')}<a class="btn edge" href="${mail}">Email us</a></p></div>
<ul class="terms">
<li>No refunds are available after the deposit is finalized.</li>
<li>The deposit may be transferred to another litter if the buyer asks.</li>
<li>If the gender you asked for on your application is not available once the litter is born, you may transfer your deposit to an upcoming litter or change gender.</li>
<li>Buyers with a completed deposit may receive personal videos and pictures, upon request, within 24 hours.</li>
</ul></div></section>`,
  });

  const field = ({ id, label, type = 'text', auto, required, mode, max = 120 }) => `<p class="field"><label for="${id}">${label}${required ? '' : ' <i>(optional)</i>'}</label><input id="${id}" name="${id}" type="${type}"${auto ? ` autocomplete="${auto}"` : ''}${mode ? ` inputmode="${mode}"` : ''} maxlength="${max}"${required ? ' required' : ''}></p>`;
  page({
    file: 'apply.html',
    title: `Puppy application | ${contact.name}, ${contact.town}`,
    description: 'Apply for a Golden Retriever puppy from PDA Goldens in North Ogden, Utah.',
    script: `<script type="module" src="apply.js?${version}"></script>\n`,
    body: `<div class="wrap title narrow"><h1>Puppy application</h1>
<p class="lead">Your answers go into an email to us. You check it and send it from your own email app.</p></div>
<div class="wrap narrow">
<form id="application" action="mailto:${contact.email}?subject=Puppy%20application" method="post" enctype="text/plain">
<div class="pair">${field({ id: 'first', label: 'First name', auto: 'given-name', required: true, max: 60 })}${field({ id: 'last', label: 'Last name', auto: 'family-name', required: true, max: 60 })}</div>
<div class="pair">${field({ id: 'email', label: 'Email', type: 'email', auto: 'email', required: true })}${field({ id: 'phone', label: 'Phone', type: 'tel', auto: 'tel', max: 30 })}</div>
<p class="field"><label for="address">Address <i>(optional)</i></label><textarea id="address" name="address" rows="2" maxlength="200" autocomplete="street-address"></textarea></p>
<fieldset><legend>Gender of puppy</legend><div class="choices">${['Female', 'Male', 'Either'].map((g) => `<label><input type="radio" name="gender" value="${g}" required><span>${g}</span></label>`).join('')}</div></fieldset>
${field({ id: 'plan', label: 'I plan on having this dog for', max: 200 })}
<p class="field"><label for="home">Your current living situation and the animals in your home <i>(optional)</i></label><textarea id="home" name="home" rows="5" maxlength="1500"></textarea></p>
<p><button class="btn gold" type="submit">Continue to my email app</button></p>
<p class="small">This page does not store your answers or send them anywhere. We get them only when you press Send in your email app.</p>
</form>
<section id="ready" hidden aria-labelledby="ready-title">
<h2 id="ready-title" tabindex="-1">Now press Send in your email app</h2>
<p>Your application is written out in an email to ${contact.email}. It reaches us once you send it.</p>
<p>If no email opened, or part of it is missing, copy the application and paste it into an email to us. You can also call <a href="${tel}">${contact.phone}</a>.</p>
<p class="actions"><button class="btn gold" id="copy" type="button">Copy the application</button><a class="btn plain" id="open-again" href="${mail}">Open the email again</a></p>
<label for="letter">Your application</label>
<textarea id="letter" rows="12" readonly></textarea>
</section>
<h2>What happens next</h2>
<p>After reviewing your application, we will send an email with information on sending your deposit to secure your spot. The <a href="puppies.html">puppies page</a> explains each step after that.</p>
</div>`,
  });

  if (photos.gallery.length) {
    page({
      file: 'gallery.html',
      title: `Gallery | ${contact.name}, ${contact.town}`,
      description: 'Photos of the Golden Retrievers and puppies of PDA Goldens in North Ogden, Utah.',
      body: `<div class="wrap title"><h1>Gallery</h1></div>
<ul class="wrap gallery">${photos.gallery.map((p, i) => `<li>${picture(p, '(min-width: 900px) 30vw, 92vw', i < 2)}</li>`).join('')}</ul>`,
    });
  }

  page({
    file: '404.html',
    title: `Page not found | ${contact.name}`,
    description: 'This page does not exist.',
    body: `<div class="wrap title"><h1>We can't find that page</h1><p class="lead">It may have moved. The home page has everything on it.</p><p class="actions"><a class="btn gold" href="./">Go to the home page</a>${call('edge')}</p></div>`,
  });

  cpSync(join(root, 'assets'), out, { recursive: true });
  cpSync(join(root, 'src/fonts'), join(out, 'fonts'), { recursive: true });
  for (const file of ['style.css', 'apply.js']) cpSync(join(root, 'src', file), join(out, file));
  return { out, photos };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { photos } = await build();
  const count = Object.keys(photos.dogs).length + photos.gallery.length + (photos.home ? 1 : 0);
  console.log(`Built dist/ with ${count} photo${count === 1 ? '' : 's'}.`);
}
