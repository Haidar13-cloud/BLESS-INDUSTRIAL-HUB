'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname,'../public',name),'utf8');
test('Halaman login hanya memakai email dan kata sandi tanpa tombol pihak ketiga',()=>{
 const auth=read('auth-layout.js'),css=read('auth-layout.css');
 assert.match(auth,/type="submit" class="bl-auth-primary">Masuk/);
 assert.doesNotMatch(auth,/data-action="google"|googleLogo|Masuk dengan Google/i);
 assert.doesNotMatch(css,/bl-auth-google-short/);
 assert.match(auth,/\/api\/auth\/login/);
});
test('WhatsApp menggunakan bubble chat dan tombol bundar hijau terpisah',()=>{
 const ui=read('final-ui.js'),css=read('final-ui.css');
 assert.match(ui,/class="bf-wa-caption"/);
 assert.match(ui,/href="https:\/\/wa\.me\/628111087355"/);
 assert.match(css,/\.bf-whatsapp \.bl-whatsapp-symbol\{[^}]*border-radius:50%/s);
});
test('Modal editor mempunyai title dan X sticky sebagai satu header tanpa kotak',()=>{
 const app=read('app.js'),css=read('final-ui.css');
 assert.match(app,/class="modal-box bl-editor-modal"><div class="bl-editor-modal-header">/);
 assert.match(css,/\.bl-editor-modal-header\{position:sticky;top:0/);
 assert.match(css,/\.bl-editor-modal-header \.modal-close\{[^}]*border:0!important/s);
 assert.match(app,/id="product-edit-form"/);
});
