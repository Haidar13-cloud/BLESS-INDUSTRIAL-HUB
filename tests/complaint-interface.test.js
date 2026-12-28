'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ops=fs.readFileSync(path.join(__dirname,'../public/operations.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'../public/final-ui.css'),'utf8');
const schema=fs.readFileSync(path.join(__dirname,'../db/schema.sql'),'utf8');
test('Admin sidebar sticky saat scroll; menu mobile tetap dapat digeser',()=>{
 assert.match(css,/\.bf-admin-screen \.bf-admin-side\s*\{\s*position:sticky;top:98px/);
 assert.match(css,/max-height:calc\(100dvh - 112px\);overflow-y:auto/);
 assert.match(css,/@media\s*\(max-width:700px\)[\s\S]*?\.bf-admin-screen \.bf-admin-side\{position:sticky;top:81px/);
});
test('Status komplain selesai hanya lihat riwayat, tidak ada form tanggapan',()=>{
 assert.match(ops,/c\.status==='resolved'\?'Lihat Riwayat':'Tanggapi'/);
 assert.match(ops,/finished\?'<div class="ops-complaint-closed">/);
 assert.match(ops,/id="op-admin-complaint-reply"/);
 assert.match(ops,/op-complaint-followup/);
 assert.doesNotMatch(ops,/prompt\('Tanggapan admin untuk pelanggan:/);
 assert.match(schema,/CREATE TABLE IF NOT EXISTS complaint_messages/);
});
test('Riwayat akun membuka pesanan/RFQ terpilih dan alur pesan komplain langsung',()=>{
 const redesign=fs.readFileSync(path.join(__dirname,'../public/redesign.js'),'utf8');
 const ui=fs.readFileSync(path.join(__dirname,'../public/final-ui.js'),'utf8');
 assert.match(redesign,/\/track\?type=order&code=\$\{encodeURIComponent\(o\.code\)\}/);
 assert.match(redesign,/\/track\?type=rfq&code=\$\{encodeURIComponent\(r\.code\)\}/);
 assert.match(ui,/const bfGoForTracking=go/);
 assert.match(ui,/S\.trackParams=\{code,email,type\}/);
});
