#!/usr/bin/env node
// Assemble the single-file distribution (dist/ubahn-solver.html) from the
// split sources. The single file is fully self-contained: open it directly
// in a browser, no server needed.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const read = f => fs.readFileSync(f, 'utf8');
const sharedThemePath = process.env.JEHLP_THEME_PATH || process.env.JWKNT_THEME_PATH || '../site-theme/v2/theme.js';
const sharedBasePath = process.env.JEHLP_BASE_PATH || '../site-theme/v2/base.css';
const sharedThemeUrl = 'https://jehlp.net/site-theme/v2/theme.js';
const sharedThemeFetchUrl = 'https://jehlp.net/site-theme/v2/theme.js';
const sharedBaseUrl = 'https://jehlp.net/site-theme/v2/base.css';
const sharedTheme = fs.existsSync(sharedThemePath)
  ? read(sharedThemePath)
  : execFileSync('curl', ['-fsSL', sharedThemeFetchUrl], { encoding: 'utf8' });
let sharedBase = fs.existsSync(sharedBasePath)
  ? read(sharedBasePath)
  : execFileSync('curl', ['-fsSL', sharedBaseUrl], { encoding: 'utf8' });

// This solver is a working surface. Do not ship an unused reading font.
const usesReadingFont = /var\(\s*--reading\b/.test(read('css/style.css') + read('index.html'));
if (!usesReadingFont) {
  sharedBase = sharedBase.replace(/@font-face\s*\{[^}]*font-family:\s*"Wrenfold Text";[^}]*\}\s*/g, '');
}

// CSS URLs are relative to the stylesheet, but an inlined stylesheet has no
// source directory. Embed utility symbols and the font for the offline build.
for (const name of ['theme-dial-dark.svg', 'theme-dial-light.svg', 'home-doorway.svg', 'search-slash.svg']) {
  const iconPath = path.join(path.dirname(sharedBasePath), 'icons', name);
  const svg = fs.existsSync(iconPath) ? read(iconPath)
    : execFileSync('curl', ['-fsSL', `https://jehlp.net/site-theme/v2/icons/${name}`], { encoding: 'utf8' });
  sharedBase = sharedBase.replaceAll(`icons/${name}`, `data:image/svg+xml,${encodeURIComponent(svg)}`);
}
let fontNotices = null;
if (usesReadingFont) {
  const fontName = 'WrenfoldText-Regular.woff2';
  const fontPath = path.join(path.dirname(sharedBasePath), 'fonts', fontName);
  const font = fs.existsSync(fontPath) ? fs.readFileSync(fontPath)
    : execFileSync('curl', ['-fsSL', `https://jehlp.net/site-theme/v2/fonts/${fontName}`]);
  sharedBase = sharedBase.replaceAll(`fonts/${fontName}`, `data:font/woff2;base64,${font.toString('base64')}`);
  fontNotices = {};
  for (const name of ['OFL-1.1.txt', 'Noto-Debian-copyright.txt', 'Wrenfold-README.txt']) {
    const noticePath = path.join(path.dirname(sharedBasePath), 'fonts', name);
    fontNotices[name] = fs.existsSync(noticePath) ? read(noticePath)
      : execFileSync('curl', ['-fsSL', `https://jehlp.net/site-theme/v2/fonts/${name}`], { encoding: 'utf8' });
  }
}
const faviconPath = path.join(path.dirname(sharedBasePath), 'favicons', 'logical-solver.png');
const favicon = fs.existsSync(faviconPath) ? fs.readFileSync(faviconPath)
  : execFileSync('curl', ['-fsSL', 'https://jehlp.net/site-theme/v2/favicons/logical-solver.png']);
const markPath = path.join(path.dirname(sharedBasePath), 'marks', 'logical-solver.png');
const mark = fs.existsSync(markPath) ? fs.readFileSync(markPath)
  : execFileSync('curl', ['-fsSL', 'https://jehlp.net/site-theme/v2/marks/logical-solver.png']);

let html = read('index.html');
// Keep redistribution notices in the offline file without adding visible UI.
if (fontNotices) html = html.replace('</head>', () => `<script type="application/json" id="wrenfold-font-notices">${JSON.stringify(fontNotices).replaceAll('<', '\\u003c')}</script>\n</head>`);
// GitHub Pages uses query strings to prevent mixed cached split-source files;
// the self-contained build strips them before replacing the script tags.
html = html.replace(/((?:src|href)="[^"?]+)\?v=[^"&]+(?=")/g, '$1');
html = html.replace('https://jehlp.net/site-theme/v2/favicons/logical-solver.png', `data:image/png;base64,${favicon.toString('base64')}`);
html = html.replace('https://jehlp.net/site-theme/v2/marks/logical-solver.png', `data:image/png;base64,${mark.toString('base64')}`);
html = html.replace('<link rel="stylesheet" href="https://jehlp.net/site-theme/v2/base.css">', () => `<style>\n${sharedBase}</style>`);
html = html.replace(`<script src="${sharedThemeUrl}"></script>`, () => `<script>\n${sharedTheme}</script>`);
html = html.replace('<script src="js/status-announcements.js"></script>', () => '<script>\n' + read('js/status-announcements.js') + '</script>');
html = html.replace('<script src="js/rule-filter.js"></script>', () => '<script>\n' + read('js/rule-filter.js') + '</script>');
const css = read('css/style.css');
const engine = read('js/engine.js');
let stepper = read('js/stepper.js');
const app = read('js/app.js');

// strip the node module guard from the stepper for inlining
const guard = stepper.indexOf("if (typeof module !== 'undefined')");
if (guard >= 0) stepper = stepper.slice(0, guard).trimEnd() + '\n';

html = html.replace('<link rel="stylesheet" href="css/style.css">', () => '<style>\n' + css + '</style>');
const sumsEngine = read('js/sums-engine.js');
let sumsStepper = read('js/sums-stepper.js');
const sumsApp = read('js/sums-app.js');
const a38Engine = read('js/a38-engine.js'), a38Stepper = read('js/a38-stepper.js'), a38App = read('js/a38-app.js');
const caveEngine = read('js/cave-engine.js'), caveStepper = read('js/cave-stepper.js'), caveApp = read('js/cave-app.js');
const logicSolver = read('js/vendor/logic-solver.bundle.js');
const a38Worker = logicSolver + '\n' + a38Engine + '\nonmessage=function(e){postMessage(A38Engine.solve(e.data,e.data.time||10));};';
const a38StepWorker = a38Stepper + '\nonmessage=function(e){var st=e.data.state;var x=A38Stepper.step(e.data.cfg,st);postMessage({x:x,state:st});};';
const caveWorker = logicSolver + '\n' + caveEngine + '\n' + caveStepper + '\nonmessage=function(e){postMessage(CaveEngine.solve(e.data,e.data.time||10));};';
const caveStepWorker = logicSolver + '\n' + caveEngine + '\n' + caveStepper + '\nonmessage=function(e){var s=e.data.state;var m=CaveStepper.step(e.data.cfg,s);postMessage({move:m,state:s});};';
html = html.replace(
  '<script src="js/engine.js"></script>\n<script src="js/stepper.js"></script>\n<script src="js/app.js"></script>\n<script src="js/sums-engine.js"></script>\n<script src="js/sums-stepper.js"></script>\n<script src="js/sums-app.js"></script>\n<script src="js/vendor/logic-solver.bundle.js"></script>\n<script src="js/a38-engine.js"></script>\n<script src="js/a38-stepper.js"></script>\n<script src="js/a38-app.js"></script>\n<script src="js/cave-engine.js"></script>\n<script src="js/cave-stepper.js"></script>\n<script src="js/cave-app.js"></script>',
  () => '<script>\n' + engine + '\n/* ================= stepper (human-rule deductions) ================= */\n' + stepper + '\n' + app + '\n/* ================= japanese sums ================= */\n' + sumsEngine + '\n' + sumsStepper + '\n' + sumsApp + '\n/* ================= A38 SAT ================= */\n' + logicSolver + '\n' + a38Engine + '\nwindow.A38_WORKER_SOURCE=' + JSON.stringify(a38Worker) + ';\nwindow.A38_STEP_WORKER_SOURCE=' + JSON.stringify(a38StepWorker) + ';\n' + a38Stepper + '\n' + a38App + '\n/* ================= Cave ================= */\n' + caveEngine + '\nwindow.CAVE_WORKER_SOURCE=' + JSON.stringify(caveWorker) + ';\nwindow.CAVE_STEP_WORKER_SOURCE=' + JSON.stringify(caveStepWorker) + ';\n' + caveStepper + '\n' + caveApp + '</script>'
);
if (/<script\b[^>]*\bsrc=|<link\b[^>]*\brel="stylesheet"|<img\b[^>]*\bsrc="https?:|url\(["']?(?:https?:|icons\/|fonts\/)/i.test(html)) {
  throw new Error('Single-file build still contains a runtime script, stylesheet, or remote CSS asset.');
}
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/ubahn-solver.html', html);
console.log('built dist/ubahn-solver.html (' + html.length + ' bytes)');
