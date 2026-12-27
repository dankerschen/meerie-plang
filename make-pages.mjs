// Writes the personal apps p/, c/ and m/ from index.html. Run after changing
// index.html:  node make-pages.mjs   (the results are committed, hosting needs no build).
import fs from 'node:fs';

const template = fs.readFileSync('index.html', 'utf8').replace(/\r\n/g, '\n');

for (const initial of ['P', 'C', 'M']) {
  const dir = initial.toLowerCase();
  const name = `Meerie ${initial}`;
  const page = template
    .replace('<body>', `<body data-child="${initial}">`)
    .replace('<title>Meerie Plang</title>', `<title>${name}</title>`)
    .replace('content="Meerie Plang">', `content="${name}">`)
    .replaceAll('./icons/icon-', `../icons/${dir}-`)
    .replaceAll('./img/', '../img/')
    .replace('./style.css', '../style.css')
    .replace('./rotation.js', '../rotation.js')
    .replace('./cage.js', '../cage.js')
    .replace('./app.js', '../app.js');
  const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
  Object.assign(manifest, { id: './', name, short_name: name });
  for (const icon of manifest.icons) icon.src = icon.src.replace('./icons/icon-', `../icons/${dir}-`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(`${dir}/index.html`, page);
  fs.writeFileSync(`${dir}/manifest.webmanifest`, JSON.stringify(manifest, null, 2) + '\n');
}
