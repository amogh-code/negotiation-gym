/* Joins the source files into one page that works offline: node build.js */
const fs = require('fs'), path = require('path'), r = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
const font = path.join(__dirname, 'fonts/archivo.woff2');
const face = fs.existsSync(font) ? `@font-face{font-family:Archivo;src:url(data:font/woff2;base64,${fs.readFileSync(font).toString('base64')}) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:block}\n` : '';
const js = ['signature', 'art', 'scenarios', 'engine', 'analysis', 'speech', 'lessons', 'ui'].map(f => r('src/' + f + '.js')).join('\n');
const out = r('src/index.html').replace('<!--STYLE-->', () => '<style>' + face + r('src/style.css') + '</style>').replace('<!--SCRIPT-->', () => '<script>' + js.replace(/<\/script/g, '<\\/script') + '</script>');
fs.mkdirSync(path.join(__dirname, 'docs'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'docs/index.html'), out); fs.writeFileSync(path.join(__dirname, 'docs/.nojekyll'), '');
console.log('docs/index.html', (out.length / 1024).toFixed(0) + ' KB', face ? '' : '(no font file, using system fonts)');
