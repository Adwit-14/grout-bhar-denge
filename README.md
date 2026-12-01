# Grout Bhar Denge

A satisfying 3D repair game. Drag along the glowing crack and the mason fills it with grout:
"इसमें ग्राउट भर देंगे!" Built with three.js and Vite, plain JavaScript, mobile-first (portrait).

**Play:** https://adwit-14.github.io/grout-bhar-denge/

## Features
- Repair places: tiles, brick wall, bridge, pool, plus pothole, phone screen, broken heart and bathroom unlocked by level
- 3D scene with lighting and shadows, grout that pours and dries
- Mason character that reacts to every fill and says the line
- Speed-ups every 2 fills, level-up every 3 fills
- Coins, stars, before/after screen, shop, daily reward
- Hindi / English toggle, share, pause, saved progress (localStorage)

## Run locally
```bash
npm install
npm run dev      # dev server
npm run build    # production build into dist/
```

## Project layout
```
index.html            page shell
src/main.js           game code
src/style.css         UI styles
public/               manifest, service worker (icons and audio are generated, see below)
assets-b64/           binary assets stored as base64 text
scripts/decode-assets.mjs   decodes assets-b64/ into src/assets and public/ before dev/build
.github/workflows/    GitHub Pages deploy (runs on every push to main)
```

## Deploys
Every push to `main` builds the game and publishes it to GitHub Pages through GitHub Actions.

## Credits
Character face and the audio line are from a reel, used with the permission of the people involved.
