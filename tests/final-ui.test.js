'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..');
test('BLESS final: satu header, kategori tanpa scroll, Pre Order, footer Zalora-style, dan admin selaras',async()=>{
 let html='';const app={get innerHTML(){return html},set innerHTML(v){html=v}};
 const loc={pathname:'/',search:''};
 const products=[
  {id:1,sku:'BL-HSK',name:'HSK63A Shrink Fit Holder',description:'Holder',specifications:'HSK63A Bore 12 mm',category:'Tool Holding',brand:'BLESS',price:1750000,stock:0,image:'/assets/products/tool-08.webp',active:1,featured:1,fulfillment:'indent',lead_days:14},
  {id:2,sku:'BL-END',name:'End Mill Carbide',description:'Carbide',specifications:'Ø10 mm',category:'Cutting Tools',brand:'BLESS',price:140000,stock:10,image:'/assets/products/tool-01.webp',active:1,featured:1,fulfillment:'ready',lead_days:0}
 ];
 const dummy={textContent:'',dataset:{},className:'',classList:{add(){},remove(){},toggle(){}},getAttribute(){return null},setAttribute(){}};
 const document={querySelector(sel){return sel==='#app'?app:dummy},getElementById(sel){return sel==='app'?app:null},querySelectorAll(){return []},addEventListener(){},body:{classList:{add(){},remove(){},toggle(){}}}};
 const ctx={console,document,location:loc,history:{pushState(_,__,p){const u=new URL(p,'http://t.local');loc.pathname=u.pathname;loc.search=u.search},replaceState(_,__,p){const u=new URL(p,'http://t.local');loc.pathname=u.pathname;loc.search=u.search}},localStorage:{getItem(key){return key==='bless_cart_v2'?'{}':'[]'},setItem(){},removeItem(){}},URL,URLSearchParams,Date,Intl,fetch:async url=>({ok:true,json:async()=>url==='/api/products'?{products}:url==='/api/me'?{user:null}:{categories:["Semua","Cutting Tools","Tool Holding","Measuring Tools"]}}),setTimeout,clearTimeout,setInterval(){return 1},queueMicrotask,addEventListener(){},scrollTo(){throw Error('Unexpected forced scrolling')}};
 vm.createContext(ctx);
 for(const file of ['app.js','operations.js','redesign.js','auth-layout.js','final-ui.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'public',file),'utf8'),ctx);
 await new Promise(r=>setTimeout(r,15));
 vm.runInContext('S.products='+JSON.stringify(products)+';render()',ctx);
 assert.match(html,/class="bf-header bf-header-sticky"/);assert.match(html,/class="bf-header-brand"/);assert.doesNotMatch(html,/<a[^>]*class="bl-home/);
 assert.match(html,/id="global-search"/);assert.equal((html.match(/id="global-search"/g)||[]).length,1);
 assert.match(html,/>Pre Order<\/button>/);assert.match(html,/PO · ±14 hari kerja/);
 assert.doesNotMatch(html,/class="category-panel"|Lihat Detail|Ulasan Pembeli|Produk Tersimpan/);
 // The hidden old 'Lihat Semua Produk' link must not bleed through between filter chips.
 assert.doesNotMatch(html,/Lihat Semua Produk/);
 for(const txt of ['Brand & Mitra Kerja Sama','Metode Pembayaran','Jasa Pengiriman','Layanan Pelanggan','Informasi & Akun'])assert.ok(html.includes(txt),txt);
 assert.match(html,/identity\/bca\.svg/);assert.match(html,/identity\/jne\.png/);assert.match(html,/identity\/emuge\.svg/);
 assert.doesNotMatch(html,/Layanan Regrinding<\/a><\/div><\/section><section class="bl-/);
 loc.pathname='/product/1';vm.runInContext('render()',ctx);assert.match(html,/>Pre Order<\/button>/);
 // The account profile must not inherit storefront's sticky header behavior.
 loc.pathname='/account';
 const profileHeader=vm.runInContext('header()',ctx);
 assert.match(profileHeader,/class="bf-header bf-header-static"/);
 loc.pathname='/catalog';
 const catalogHeader=vm.runInContext('header()',ctx);
 assert.match(catalogHeader,/class="bf-header bf-header-sticky"/);
 loc.pathname='/admin';vm.runInContext("S.me={id:1,role:'admin',email:'admin@bless.example',name:'Admin'};S.adminTab='overview';S.adminData.overview={pending:{count:0},waiting:{count:0},needs_payment:{count:0},low_stock:{count:0}};render()",ctx);
 assert.match(html,/class="admin-screen bf-admin-screen"/);assert.match(html,/class="admin-side bf-admin-side"/);assert.match(html,/data-tab="reports"/);assert.match(html,/Dashboard Operasional/);
 const css=fs.readFileSync(path.join(ROOT,'public','final-ui.css'),'utf8');assert.match(css,/\.bf-header\{position:sticky/);assert.match(css,/\.bf-search button\{/);
 const patch=fs.readFileSync(path.join(ROOT,'public','redesign.js'),'utf8');assert.doesNotMatch(patch,/scrollIntoView/);
});
