'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,'public',f),'utf8');
test('Header memakai logo asli, ikon home saja, satu kaca pembesar dan ruang pencarian terbatas',()=>{
 const ui=read('redesign.js'),css=read('auth-layout.css');
 const nav=ui.split('function blNavBar()')[1].split('\nheader=blNavBar;')[0];
 assert.ok(nav.includes('/assets/logo-bless.png'));
 assert.ok(!nav.includes('bl-logo-caption'));
 assert.equal((nav.match(/blIcon\('search'/g)||[]).length,1);
 assert.ok(nav.includes('aria-label="Beranda"'));
 assert.match(css,/max-width:680px/);
});
test('Satu login profil untuk pelanggan dan admin, menu akun memiliki status aktif',()=>{
 const auth=read('auth-layout.js'),ui=read('redesign.js'),css=read('auth-layout.css');
 assert.match(ui,/go\(S.me\?\.role==='admin'\?'\/admin':S.me\?\.role==='customer'\?'\/account':'\/login'\)/);
 assert.match(auth,/bl-auth-screen/);
 assert.match(auth,/bl-customer-register/);
 assert.match(auth,/bl-unified-login/);
 assert.match(auth,/api\/auth\/login/);
 assert.doesNotMatch(auth,/admin-login-form/);
 assert.match(auth,/history\.replaceState\(\{\},'', '\/'\)/);
 assert.match(css,/\.bl-account-sidebar a\.selected/);
 assert.match(css,/\.admin-side button\.active/);
});
