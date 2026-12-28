'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'public/redesign.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'public/redesign.css'), 'utf8');

test('Header hanya menggunakan ikon Home dan tetap mengambang transparan', () => {
  assert.match(js, /aria-label="Beranda" title="Beranda"/);
  assert.doesNotMatch(js, /<span>Home<\/span>/);
  assert.match(css, /\.bl-header\{background:rgba\(13,34,57,\.61\)/);
  assert.match(css, /backdrop-filter:blur\(23px\)/);
  assert.match(js, /bl-search-results/);
});
test('Slider memiliki navigasi kiri-kanan pada ketinggian sama', () => {
  assert.match(js, /data-bl="hero-prev"/);
  assert.match(js, /data-bl="hero-next"/);
  assert.match(css, /\.bl-hero-prev,\.bl-hero-next\{display:flex;align-items:center;justify-content:center;position:absolute;top:50%/);
  assert.match(js, /setInterval\(\(\)=>/);
});
test('Mitra serta pembayaran ditampilkan berurutan dan WhatsApp berupa bubble putih', () => {
  for (const name of ['EMUGE FRANKEN', 'NAWA', 'SCHÜSSLER', 'PH HORN', 'SMW AUTOBLOK']) assert.ok(js.includes(name));
  for (const name of ['BCA', 'BRI', 'BNI', 'Mandiri']) assert.ok(js.includes(name));
  assert.ok(js.indexOf('class="bl-partner"') < js.indexOf('class="bl-payment"'));
  assert.match(css, /\.bl-company-info\{display:flex;flex-direction:column/);
  assert.match(js, /bl-whatsapp-float/);
  assert.match(css, /\.bl-whatsapp-float\{position:fixed;[^}]*background:rgba\(255,255,255,\.97\)/);
});
