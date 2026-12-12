# adrianorangel.org

My personal site, a grid of colorful project tiles. Plain HTML, one stylesheet and one small script, served by GitHub Pages at [adrianorangel.org](https://www.adrianorangel.org).

```
index.html     Name, one-line intro, a tile per project with a screenshot of it, contact links
atlas.html     Where should you live?, told in real screens (img/atlas/)
songdeck.html  songdeck, told in its real Anki cards (img/songdeck/)
vocab.html     Vocab ladders (how they were made)
ehhs.html      EHHS Chrome Extension, told in real screens (img/ehhs/)
columbia-extension.html  Old address; sends visitors to ehhs.html#columbia
earth-now.html Earth Now, told in real renders (img/earth-now/)
csi.html       Columbia Space Initiative
fun-facts.html Fun facts: places I've been, astronauts I've met (photos go in img/astronauts/)
miel.html      Miel, told as one order start to finish in real screens (showcase.css, showcase.js, img/miel/)
img/           Tile screenshots, 800×600
style.css      Shared styles for every page
showcase.css   Extra styles for pages told in screens (miel.html): numbered steps, iPhones you can scroll inside
showcase.js    Tap-to-enlarge pictures; phones that open part-way down their page
atlas-facts.js Fills in the atlas's current counts on index.html and atlas.html
CNAME          Custom domain for GitHub Pages
```

## One domain for every project

This repository is named `adrimayy.github.io`, which makes it the account's own site, so its domain covers every project on the account: a project repository with GitHub Pages turned on appears at `www.adrianorangel.org/<repository name>/` with nothing to set up, and its old `adrimayy.github.io` address redirects there. The atlas is at [www.adrianorangel.org/where-should-you-live](https://www.adrianorangel.org/where-should-you-live/). Earth Now is at [www.adrianorangel.org/earth-now](https://www.adrianorangel.org/earth-now/), from the [earth-now](https://github.com/adrimayy/earth-now) repository. Don't rename this repository or give a project its own custom domain, or that stops.

## Numbers that keep themselves current

The atlas publishes its own counts with each release, in [`data/facts.json`](https://github.com/adrimayy/where-should-you-live/blob/main/data/facts.json): release, the day it came out, cities, countries, factors, groups, languages. A number on this site that comes from there is written as `<span data-fact="cities">744</span>`, and `atlas-facts.js` replaces it with the live one when the page opens. The number typed in the page is only what shows if that file can't be reached, so nothing here needs editing when the atlas changes.

## Adding a project

1. Copy one of the project pages, such as `songdeck.html`, and rewrite it. Keep the same three parts: what it is, why I made it, and how it works or what I learned.
2. Add a tile for it in `index.html`: copy a `<div class="card">`, put a real screenshot of the project in `img/` (or, until there is one, a short line of large text, like the songdeck tile), pick a soft background color for `--bg`, and use the same color as `--c` on the project page's `<body>`. The picture and text link to the working project if there is one, otherwise to its page here. Under them go the buttons: "Open" (dark) for the working project, and "How I built it" for its page here. A tile shows only the buttons it has.
3. Commit and push to `main`. GitHub Pages updates in about a minute.

No build step. Open any page in a browser to preview it.

## When you change a picture or stylesheet

The pictures in img/miel/ are linked with ?v= too (miel.html). Raise it when you replace one, or browsers keep showing the old picture.

## When you change style.css

Raise the `?v=` after `style.css` in every page's `<link>` (all pages use the same one). Browsers keep the old stylesheet for a while otherwise, and the new pages show up with the old styles.
