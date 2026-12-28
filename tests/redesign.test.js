'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(base,'public','index.html'),'utf8');
const js=fs.readFileSync(path.join(base,'public','redesign.js'),'utf8');
const css=fs.readFileSync(path.join(base,'public','redesign.css'),'utf8');
const backend=fs.readFileSync(path.join(base,'server.js'),'utf8');
test('Tampilan pelanggan yang disepakati mengganti desain lama',()=>{
 assert.match(html,/redesign\.js/);assert.match(html,/redesign\.css/);assert.doesNotMatch(html,/src="\/reviews\.js"/);
 assert.match(js,/header=blNavBar/);assert.match(js,/home=function\(\)/);assert.match(js,/catalog=function\(\)/);
 assert.match(js,/productCard=function\(p\)/);assert.match(js,/setInterval\(/);
 assert.match(js,/Riwayat pencarian/);assert.match(js,/data-bl="profile"/);assert.match(js,/PO · ±/);
 assert.doesNotMatch(js,/Lihat Ulasan|Ulasan Pembeli|Produk Tersimpan|Beri Rating/);
 assert.match(css,/\.bl-header\{position:sticky/);assert.match(css,/backdrop-filter:blur/);
 assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});
test('Tidak ada endpoint ulasan publik dan profil tetap dilindungi login',()=>{
 assert.doesNotMatch(backend,/if\(method==='POST'&&endpoint==='\/api\/reviews'\)/);
 assert.match(backend,/endpoint==='\/api\/my\/profile'/);
 assert.match(backend,/u\?\.role!=='customer'/);
});
