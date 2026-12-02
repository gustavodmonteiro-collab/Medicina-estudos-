// Junta o build do modo "artifact" num único HTML (JS e CSS embutidos),
// no formato que o Claude publica como artefato: sem <html>/<head>/<body>.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'dist-artifact';
const assets = readdirSync(join(dir, 'assets'));
const js = assets.filter((f) => f.endsWith('.js'));
const css = assets.filter((f) => f.endsWith('.css'));
if (js.length !== 1) throw new Error(`Esperava 1 arquivo JS, achei ${js.length}: ${js}`);

const code = readFileSync(join(dir, 'assets', js[0]), 'utf8').replace(/<\/script/gi, '<\\/script');
const style = css.map((f) => readFileSync(join(dir, 'assets', f), 'utf8')).join('\n').replace(/<\/style/gi, '<\\/style');

const html = `<title>Residência ENARE</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="description" content="Fila de estudo adaptativa para a residência médica (ENARE).">
<style>${style}</style>
<div id="root"></div>
<script type="module">${code}</script>
`;
writeFileSync(join(dir, 'residencia.html'), html);
console.log(`residencia.html: ${(html.length / 1024).toFixed(0)} KB`);
