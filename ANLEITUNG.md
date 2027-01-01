# Meerie Plang

Address: https://dankerschen.github.io/meerie-plang/ (personal apps: add `p/`, `c/` or `m/`).


## Install on each iPhone

Use the address above.

1. Open the address in **Safari**.
2. Tap **Share** (the square with the arrow; on newer iOS it may be behind the **⋯** button).
3. Tap **Add to Home Screen** (in your iPhone's language). If there is an "Open as Web App" switch, leave it on. Then tap **Add**.
4. Open **Meerie Plang** from the Home Screen (with internet, this first time).
5. Choose who uses this phone: **P**, **C**, **M** or **Elteren**. Do this in the Home Screen app, not in Safari: the two do not share the choice.
6. Test: switch on aeroplane mode, close the app and open it again.

To change the choice later, tap the button at the top left ("P ▾" or "Elteren ▾").

## One app per child

Besides the family app at the main address, each child has their own: add `p/`, `c/` or `m/` to the address (for example `…/p/`), open it in Safari and add that one to the Home Screen. It is called "Meerie P", "Meerie C" or "Meerie M", has its own icon and opens straight on that child's job, so step 5 is not needed.

## Jobs

🧺 Wäsch maachen, 🧹 Botzen, 🗑️ Poubelle erausdroen. Each job belongs to one part of the cage: 🧺 lower left, 🧹 upper floor, 🗑️ lower right.

## Views

- **P, C, M:** this week's job, very large, and next week's below.
- **Elteren:** all three jobs, next week, and the button **Joresplang**.
- ‹ and › browse the weeks, **Haut** jumps back.

## The cage drawing

The app shows the cage as a picture with its three parts (upper floor, lower left, lower right), each tinted in the colour of the child who does it (P coral, C purple, M turquoise). The family's three guinea pigs roam the whole cage, up and down the stairs, nibble and doze; with "Reduce Motion" switched on in iOS they stay still. On the first start, each child taps their own part of the cage. `Meerie-Plang-Kafeg.pdf` shows all three weeks on one A4 landscape page, to hang next to the cage.

## Printing the year plan

- `Meerie-Plang-2027.pdf` is ready to print (one A4 page, landscape).
- For another year: open the address on a computer, choose Elteren, then **Joresplang**, pick the year and press **Drécken**. Set paper to A4, landscape, and scale to 100 %.
- In the iPhone Home Screen app, **Drécken** opens the share sheet with a ready-made PDF (years 2026 to 2036, and the cage poster); choose **Print** there.

## Publishing (GitHub Pages)

The site is these files, served from the root of the repository:
`index.html`, `style.css`, `app.js`, `rotation.js`, `cage.js`, `sw.js`, `manifest.webmanifest`, `icons/`, `p/`, `c/`, `m/`.

The page shows only the initials P, C and M.

## Updates

Upload the changed files. The phones fetch the new version the next time the app is opened with internet; reinstalling is not needed. An app that was already open shows it after it is closed and opened again.

After changing `index.html` or the manifest, run `node make-pages.mjs` to refresh `p/`, `c/` and `m/`.

## Changing the rotation

Jobs and the anchor date are at the top of `rotation.js`. Check with:

```powershell
node --test test.mjs
```
