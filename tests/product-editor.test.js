'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bless-editor-test-'));
process.env.DB_PATH=path.join(tmp,'test.sqlite');process.env.UPLOAD_DIR=path.join(tmp,'uploads');
process.env.BLESS_HISTORY_SEED='0';
const {server,db}=require('../server');
let base,cookie;
async function hit(url,payload=null){const r=await fetch(base+url,{method:payload?'POST':'GET',headers:{...(cookie?{Cookie:cookie}:{}),...(payload?{'Content-Type':'application/json'}:{})},body:payload?JSON.stringify(payload):undefined});let data=await r.json().catch(()=>null);return {status:r.status,data,headers:r.headers};}
function expectStatus(x,status=200){assert.equal(x.status,status,JSON.stringify(x.data));return x.data;}
test('Admin bisa edit dan simpan produk: nonaktif, Pre Order, estimasi, stok, dan gambar',async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));base='http://127.0.0.1:'+server.address().port;
 try{
 const logged=await hit('/api/admin/login',{email:'admin@bless.example',password:'BlessAdmin2026!'});expectStatus(logged);cookie=logged.headers.get('set-cookie').split(';')[0];
 const products=expectStatus(await hit('/api/admin/products')).products;assert(products.length>=12);
 const before=products[0];const changed={...before,price:before.price+12000,stock:before.stock+4,active:false,fulfillment:'indent',lead_days:0,description:'Deskripsi hasil edit yang disimpan',bulk_price:0,bulk_min:0};
 const updated=expectStatus(await hit('/api/admin/products',changed)).product;
 assert.equal(updated.active,0);assert.equal(updated.fulfillment,'indent');assert.equal(updated.lead_days,14);assert.equal(updated.price,before.price+12000);assert.equal(updated.stock,before.stock+4);
 assert.equal(updated.description,'Deskripsi hasil edit yang disimpan');
 const after=expectStatus(await hit('/api/admin/products')).products.find(p=>p.id===before.id);
 assert.equal(after.lead_days,14);assert.equal(after.active,0);
 const img=expectStatus(await hit('/api/admin/products/image',{data:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4////fwAJ+wP9L86QiwAAAABJRU5ErkJggg=='}),201).image;
 assert.match(img,/^\/assets\/uploads\/[a-f0-9]{32}\.png$/);
 const withImage=expectStatus(await hit('/api/admin/products',{...after,image:img})).product;
 assert.equal(withImage.image,img);
 const next=expectStatus(await hit('/api/admin/products',{...withImage,name:'Nama hasil edit kedua',active:true})).product;
 assert.equal(next.image,img,'Gambar tidak hilang saat edit berikutnya');
 const created=expectStatus(await hit('/api/admin/products/new',{name:'Pre Order Baru',sku:'PRE-ORDER-NEW-001',category:'Tool Holding',brand:'BLESS',price:10000,stock:0,fulfillment:'indent',lead_days:7,image:'/assets/products/tool-01.webp',active:true}),201).product;
 assert.equal(created.fulfillment,'indent');assert.equal(created.lead_days,7);
 const moves=expectStatus(await hit('/api/admin/inventory')).movements;
 assert(moves.some(m=>m.action==='admin_adjustment'&&m.product_id===before.id));
 }finally{await new Promise(resolve=>server.close(resolve));db.close();fs.rmSync(tmp,{recursive:true,force:true});}
});
