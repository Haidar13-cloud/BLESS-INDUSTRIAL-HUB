'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..');
test('Semua halaman tetap dapat dirender setelah redesign, tanpa menu duplikat/review',async()=>{
 let html='';const app={get innerHTML(){return html},set innerHTML(x){html=x},insertAdjacentHTML(_,v){html+=v}};
 const loc={pathname:'/',search:''},products=Array.from({length:12},(_,i)=>({id:i+1,sku:'SKU'+i,name:'Precision Tool '+i,description:'Spesifikasi alat teknik',specifications:'Diameter Ø6 mm',category:i%3===0?'Measuring Tools':i%3===1?'Tool Holding':'Cutting Tools',brand:'BLESS Selection',price:145000+i*5000,stock:12,image:'/assets/products/tool-'+String(i+1).padStart(2,'0')+'.webp',active:1,featured:i%2,fulfillment:i===0?'indent':'ready',lead_days:i===0?14:0}));
 const dummy={textContent:'',className:'',dataset:{},classList:{add(){},remove(){},toggle(){}}};
 const doc={querySelector(s){return s==='#app'?app:dummy},getElementById(s){return s==='app'?app:null},querySelectorAll(){return []},addEventListener(){},body:{classList:{add(){},remove(){},toggle(){}}}};
 const ctx={console,location:loc,history:{replaceState(_,__,p){const u=new URL(p,'http://test.local');loc.pathname=u.pathname;loc.search=u.search},pushState(_,__,p){const u=new URL(p,'http://test.local');loc.pathname=u.pathname;loc.search=u.search}},document:doc,addEventListener(){},scrollTo(){},localStorage:{getItem(key){return key==='bless_cart_v2'?'{}':'[]'},setItem(){},removeItem(){}},URL,URLSearchParams,Intl,Date,setTimeout,clearTimeout,setInterval(){return 1},queueMicrotask,fetch:async url=>({ok:true,json:async()=>url==='/api/products'?{products}:url==='/api/me'?{user:null}:{categories:["Semua","Cutting Tools","Tool Holding","Measuring Tools"]}})};
 vm.createContext(ctx);
 for(const script of ['app.js','operations.js','redesign.js','auth-layout.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'public',script),'utf8'),ctx);
 await new Promise(r=>setTimeout(r,25));
 const screens=[['/','bl-homepage'],['/catalog','Katalog Produk'],['/product/1','Precision Tool'],['/cart','Keranjang'],['/custom','Permintaan Custom'],['/track','Pelacakan Pesanan'],['/account','Masuk ke Akun'],['/login','Masuk ke Akun'],['/register','Daftar Akun'],['/admin','Masuk ke Akun']];
 for(const [route,needle] of screens){loc.pathname=route;vm.runInContext('render()',ctx);assert.ok(html.includes(needle),`${route}: ${needle}`);assert.ok(html.includes('BLESS'));}
 loc.pathname='/';vm.runInContext('render()',ctx);
 assert.match(html,/PO · ±14 hari kerja/);
 assert.doesNotMatch(html,/class="category-panel"|Lihat Detail|Ulasan Pembeli|Riwayat Ulasan|Produk Tersimpan/);
 assert.match(html,/bl-search-results/);assert.doesNotMatch(html,/bl-profile-drawer/);
 loc.pathname='/login';vm.runInContext('render()',ctx);assert.match(html,/id="bl-unified-login"/);assert.match(html,/class="bl-auth-screen"/);
 loc.pathname='/register';vm.runInContext('render()',ctx);assert.match(html,/id="bl-customer-register"/);
 loc.pathname='/product/1';vm.runInContext('render()',ctx);assert.match(html,/data-bl="buy"/);assert.doesNotMatch(html,/Ulasan Pembeli/);
 loc.pathname='/checkout';vm.runInContext('S.cart[1]=1; render()',ctx);assert.ok(html.includes('Informasi Pemesanan'));assert.ok(html.includes('shipping_method'));
 loc.pathname='/admin';vm.runInContext('S.me={id:1,name:"Administrator",email:"admin@bless.example",role:"admin"};S.adminTab="products";S.adminData.products=S.products;render()',ctx);assert.match(html,/Tambah Produk/);assert.match(html,/Dashboard/);assert.match(html,/Laporan/);
 loc.pathname='/account';loc.search='?tab=custom';vm.runInContext('S.me={id:2,name:"Pembeli",email:"customer@test.com",role:"customer"};S.accountData={orders:[],rfqs:[]};render()',ctx);assert.match(html,/class="selected" aria-current="page">Permintaan Custom/);assert.match(html,/class="bf-account-logout" data-action="logout"/);
 // No independent admin login: a guest entering /admin sees the shared login.
 loc.pathname='/admin';loc.search='';vm.runInContext('S.me=null;render()',ctx);
 assert.equal(loc.pathname,'/login');assert.match(html,/id="bl-unified-login"/);
 // Already-authenticated users opening login return to the storefront.
 loc.pathname='/login';loc.search='';vm.runInContext('S.me={id:1,name:"Administrator",email:"admin@bless.example",role:"admin"};S.adminTab="overview";S.adminData.overview={pending:{count:0},waiting:{count:0}};render()',ctx);
 assert.equal(loc.pathname,'/');assert.match(html,/bl-homepage/);
 loc.pathname='/login';loc.search='';vm.runInContext('S.me={id:2,name:"Pembeli",email:"customer@test.com",role:"customer"};render()',ctx);
 assert.equal(loc.pathname,'/');assert.match(html,/bl-homepage/);
});
