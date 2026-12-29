# PDA Goldens

The website for PDA Goldens, a Golden Retriever breeder in North Ogden, Utah.

**[Open the site](https://bell-kevin.github.io/pda-goldens/)**

![PDA Goldens. A drawing of a golden retriever and a puppy looking out at the mountains.](assets/share.jpg)

## Changing the site

Nearly everything that changes is in [`content.js`](content.js): litters and prices, the deposit, the words about each dog, the phone and email, and the Facebook and Instagram links. Photos go in [`photos`](photos). Save a change on the main branch and the site updates itself in a minute or two.

The site asks search engines not to list it for now. To change that, set `listed` to `true` in `content.js`.

## The puppy application

The form writes an email to PDA Goldens and opens it in the visitor's own email app. The visitor sends it from there. The page sends and stores nothing, so it needs no account or server.

## Running it on a computer

It needs Node 22.

```sh
npm ci
npm test
npm run build
```

The finished site is in `dist`. The drawings are made by `art/draw.js`, and they don't show any real dog.

## Whose is what

The words about the dogs, the photos and the PDA Goldens name belong to PDA Goldens. Please don't reuse them. The fonts, Hedvig Letters Serif and Figtree, are under the SIL Open Font License, and their licences are in `src/fonts`.
