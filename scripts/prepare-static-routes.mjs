import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import sharp from 'sharp';

const template = (await readFile('dist/index.html', 'utf8'))
  .replace(/<!--page-head-->[\s\S]*?<!--\/page-head-->/, '<!--page-head--><!--/page-head-->')
  .replace(/<!--static-content-->[\s\S]*?<!--\/static-content-->/, '<!--static-content--><!--/static-content-->');
const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'));

// Keep the initial HTML readable even when connections for CSS stall. Vite
// checks for a stylesheet link when importing each route; a disabled link
// marks styles already embedded here without fetching them a second time.
async function inlineRouteStyles(html) {
  const links = html.matchAll(/<link rel="stylesheet"[^>]* href="\/(assets\/[^"]+\.css)"[^>]*>/g);
  for (const [link, file] of links) {
    const css = await readFile(join('dist', file), 'utf8');
    html = html.replace(link, () => '<style>' + css + '</style>' + link.replace('<link ', '<link disabled '));
  }
  return html;
}

// On the two illustrated landing pages, let the lead image use the connection
// first. With JS disabled the font declarations stay active from the start.
function prioritizeCover(html) {
  const faces = [];
  const page = html.replace(/<style>([\s\S]*?)<\/style>/g, (_, css) =>
    '<style>' + css.replace(/@font-face\s*\{[^{}]*\}/g, rule => {
      faces.push(rule);
      return '';
    }) + '</style>');
  if (!faces.length) return html;
  const script = '<script>(' + function afterCover() {
    const sheet = document.getElementById('cover-fonts');
    function show() {
      sheet.media = 'all';
      clearTimeout(timer);
      document.removeEventListener('load', onImage, true);
      document.removeEventListener('error', onImage, true);
    }
    function onImage(event) {
      if (event.target instanceof HTMLImageElement &&
          event.target.matches('.hero-shell__background, .new-year__scene')) show();
    }
    const timer = setTimeout(show, 2200);
    document.addEventListener('load', onImage, true);
    document.addEventListener('error', onImage, true);
    sheet.media = 'not all';
  }.toString() + ')();</script>';
  return page.replace('</head>', () => '<style id="cover-fonts">' + faces.join('') + '</style>' + script + '</head>');
}

const ssr = await mkdtemp(resolve('node_modules', '.static-pages-'));
try {
  await build({ logLevel: 'warn', publicDir: false, build: {
    ssr: 'src/prerender.tsx', outDir: ssr, manifest: false, emptyOutDir: false,
    rollupOptions: { output: { entryFileNames: 'render.mjs', chunkFileNames: '[name]-[hash].mjs' } },
  } });
  const { pages, siteOrigin, renderPage, renderPageHead, earlyImage } = await import(pathToFileURL(join(ssr, 'render.mjs')));
  const entries = ['App', 'IskinArPage', 'BookOraclePage', 'NewYearPage'];
  for (const [index, page] of pages.entries()) {
    const styles = new Set();
    const visit = key => {
      const entry = manifest[key];
      for (const dep of entry.imports ?? []) visit(dep);
      for (const css of entry.css ?? []) styles.add(css);
    };
    const routeEntry = Object.keys(manifest).find(key => manifest[key].name === entries[index] && manifest[key].isDynamicEntry);
    if (!routeEntry) throw new Error('Missing client route ' + entries[index]);
    visit(routeEntry);
    const links = [...styles].filter(css => !template.includes(css)).map(css => '<link rel="stylesheet" href="/' + css + '">');
    const html = template.replace(/<!--page-head-->[\s\S]*?<!--\/page-head-->/,
      () => '<!--page-head-->' + earlyImage(page.path) + renderPageHead(page) + '\n' + links.join('\n') + '<!--/page-head-->')
      .replace(/<!--static-content-->[\s\S]*?<!--\/static-content-->/,
        () => '<!--static-content--><div id="static-page">' + renderPage(page.path) + '</div><!--/static-content-->');
    const directory = 'dist' + page.path;
    const styled = await inlineRouteStyles(html);
    const document = earlyImage(page.path) ? prioritizeCover(styled) : styled;
    await mkdir(directory, {recursive:true});
    await writeFile(directory + 'index.html', document);
    if (page.path === '/iskin-ar/') {
      await mkdir('dist/iskin-projection', {recursive:true});
      await writeFile('dist/iskin-projection/index.html', document);
    }
  }
  await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + siteOrigin + '/sitemap.xml\n');
  const urls = pages.map(page => '  <url><loc>' + siteOrigin + page.path + '</loc></url>');
  await writeFile('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.join('\n') + '\n</urlset>\n');
  await mkdir('dist/social', {recursive:true});
  for (const [src, filename, fit] of [
    ['src/assets/backgrounds/hero-bg.webp','library','cover'],
    ['public/characters/iskin-projection-reading.webp','iskin','contain'],
    ['public/chronocards/tent.webp','tent','cover'],
    ['public/winter/festival-hall.webp','new-year','cover'],
  ]) {
    await sharp(src).resize(1200,630,{fit,background:'#102534'}).flatten({background:'#102534'}).jpeg({quality:84}).toFile('dist/social/' + filename + '.jpg');
  }
  console.log('Prepared indexable pages, legacy QR links, social previews and sitemap.');
} finally {
  await rm(ssr, {recursive:true, force:true});
}
