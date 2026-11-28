Figure portraits for the Navdar gallery. Prefer an authentic, verifiable likeness: a photograph, or a portrait made
in the person's lifetime. When none exists, a later artwork by a real artist (a painting or a statue) may be used
with portraitKind: 'interpretation', which labels it as an artist's interpretation. Never retouched or AI-generated faces.

1. Put the image in this folder (src/assets/figures/), e.g. qazi-muhammad.webp (portrait shape, about 4:5).
   The build makes the large and small versions.
2. On the figure in src/data/figures.js set:
     portrait: 'qazi-muhammad.webp',
     portraitAlt: 'What the image shows',
     portraitCredit: 'Photographer or archive, year, licence',
     portraitSource: 'https://… the page the image comes from'
The build stops if portraitAlt, portraitCredit or portraitSource is missing.
Only resize, convert or crop: never retouch or recolour a real portrait.
