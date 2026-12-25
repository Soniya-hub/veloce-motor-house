# VELOCE Motor House

A two-page concept site for an independent car dealership: a homepage with a
real-time 3D paint studio, and a filterable collection page.

**Live:** _(Vercel URL)_

## What is in here

```
index.html        homepage
collection.html   the collection, with filtering and sorting
css/veloce.css    design tokens and layout
css/fonts/        Instrument Sans (SIL Open Font License 1.1)
js/car3d.js       the 3D car and wheel
js/hero.js        boots the hero, renders the still images
js/coll3d.js      boots the collection page wheel
js/site.js        navigation, filtering, tilt and reveal
js/vendor/three/  Three.js r161 (MIT), vendored
images/           drop car photography here, see images/README.txt
```

## The 3D

No downloaded car model. The body is lofted in `js/car3d.js` from fourteen
cross-sections along its length, each carrying its own width, roofline, sill,
squareness and tumblehome. The sections are splined into one continuous skin,
the glass is picked out as a second material group on the same mesh rather
than a second object, and the nose and tail are closed with fans.

The same model renders the three collection stills and the panel image at page
load, from four camera positions and four paints, so the page ships no
photography of its own.

The car turns with the page as you scroll, holds a slow drift when the page is
still, and can be dragged directly. All motion is disabled under
`prefers-reduced-motion`.

## Running it

Static. No build step, no dependencies to install.

```bash
python3 -m http.server 8000
```

Three.js and the typeface are vendored, so the site works offline and does not
break if a CDN does.

## Adding photography

Drop images into `images/` using the names in `images/README.txt`. Anything
missing falls back to the 3D render or a placeholder, so the page never shows
a broken image.

## Notes

A fictional dealership. Inventory, specifications and prices are illustrative.

Design and build by Soniya Varshney.
