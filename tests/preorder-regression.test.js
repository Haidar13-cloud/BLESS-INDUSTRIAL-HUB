'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../public');
const read=x=>fs.readFileSync(path.join(root,x),'utf8');
test('Penamaan Pre Order dan badge PO ringkas hanya pada kartu produk',()=>{
 const operations=read('operations.js'),app=read('app.js'),redesign=read('redesign.js'),final=read('final-ui.js');
 const dashboard=read('dashboard-ui.js');
 assert.match(dashboard,/suppliers','Pre Order/);
 assert.doesNotMatch(final,/bf-order-subnav/);
 assert.match(operations,/Pre Order & Pengadaan/);
 assert.match(operations,/Pre Order \(Pesan Supplier\)/);
 assert.match(redesign,/PO · ±\$\{Math/);
 assert.match(redesign,/po\?'Pre Order':'Beli'/);
 assert.match(app,/>Pre Order · estimasi/);
 assert.doesNotMatch(app,/>PO ·/);
 assert.doesNotMatch(operations,/>PO ·/);
});
test('Form ID tidak dibaca dari properti form.id yang dapat tertimpa field bernama id',()=>{
 for(const f of ['app.js','operations.js','auth-layout.js']){
  const source=read(f);
  assert.match(source,/\.getAttribute\('id'\)/);
  assert.doesNotMatch(source,/(?:if\(|!)(?:form|f)\.id\b/);
 }
});
test('Penutupan modal selalu terlihat ketika modal digulir',()=>{
 const css=read('final-ui.css');
 assert.match(css,/\.modal-backdrop \.modal-close\{position:sticky!important/);
 assert.match(css,/\.bf-form-feedback:not\(\[hidden\]\)/);
});
