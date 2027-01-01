// Keep the profile read-only. Ship just the artwork, without the README typography or animations.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
const out = 'public/profile/';
mkdirSync(out, { recursive: true });
const svg = name => readFileSync('../assets/' + name + '.svg', 'utf8');
const write = (name, data) => writeFileSync(out + name, data);
for (const [file, names] of [['identity', ['gate', 'seal']], ['roundtable', ['hall']]]) {
  const images = [...svg(file).matchAll(/data:image\/webp;base64,([^"]+)/g)];
  if (images.length !== names.length) throw Error('Check embedded artwork in ' + file);
  names.forEach((name, i) => write(name + '.webp', Buffer.from(images[i][1], 'base64')));
}
const footer = svg('footer').split('<g transform="translate(0 0) scale')[0];
if (footer.includes('<text')) throw Error('Check footer crop');
write('horizon.svg', footer + '</svg>');
copyFileSync('../assets/DEVICON-LICENSE.txt', out + 'devicon.txt');
copyFileSync('node_modules/@fontsource/cinzel/LICENSE', out + 'cinzel.txt');
for (const [,group,name] of readFileSync('../README.md','utf8').matchAll(/src="assets\/(arsenal|creed|craft)\/([a-z]+)\.svg"/g)) {
  const source = svg(group + '/' + name);
  const art = group === 'arsenal'
    ? source.match(/<svg x="30".*?<\/svg>/s)?.[0].replace(/x="30" y="16" /,'')
    : source.match(/<g transform="translate\([^"]+\)" stroke="#C6AC73".*?<\/g>/s)?.[0]
        .replace(/translate\([^)]+\)/, 'translate(36 36)');
  if (!art) throw Error('Missing profile icon ' + name);
  write(name + '.svg', group === 'arsenal' ? art :
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 72">' + art + '</svg>');
}
for (const name of ['tailwindcss', 'astro']) {
  copyFileSync('node_modules/' + name + '/LICENSE', out + name + '.txt');
}
