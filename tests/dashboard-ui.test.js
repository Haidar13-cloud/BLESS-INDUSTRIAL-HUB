'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..');
function setup(){
 let html='';const app={set innerHTML(v){html=v},get innerHTML(){return html}};
 const loc={pathname:'/admin',search:''};
 const dummy={scrollTop:0,scrollLeft:0,textContent:'',className:'',classList:{add(){},remove(){},toggle(){}},dataset:{},getAttribute(){return null},setAttribute(){}};
 const doc={querySelector(s){return s==='#app'?app:dummy},getElementById(s){return s==='app'?app:dummy},querySelectorAll(){return []},addEventListener(){},body:{classList:{add(){},remove(){},toggle(){}}}};
 const ctx={console,document:doc,location:loc,localStorage:{getItem(k){return k==='bless_cart_v2'?'{}':'[]'},setItem(){},removeItem(){}},history:{replaceState(_,__,p){const v=new URL(p,'http://localhost');loc.pathname=v.pathname;loc.search=v.search},pushState(_,__,p){const v=new URL(p,'http://localhost');loc.pathname=v.pathname;loc.search=v.search}},fetch:async()=>({ok:true,json:async()=>({})}),Date,Intl,URL,URLSearchParams,setTimeout,clearTimeout,setInterval(){},queueMicrotask(){},addEventListener(){},scrollTo(){} };
 vm.createContext(ctx);
 for(const f of ['app.js','operations.js','redesign.js','auth-layout.js','final-ui.js','rfq-flow.js','dashboard-ui.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'public',f),'utf8'),ctx);
 vm.runInContext("S.authReady=true; S.me={id:1,role:'admin',name:'Administrator BLESS',email:'admin@bless.example'}",ctx);
 return {ctx,loc,getHtml:()=>html};
}
test('Dashboard berisi grafik dan aktivitas, tanpa tombol akses pekerjaan yang menduplikasi sidebar',()=>{
 const {ctx,getHtml}=setup();
 const trend=Array.from({length:12},(_,i)=>({month:`2026-${String(i+1).padStart(2,'0')}`,revenue:1000000*(i+1),orders:2+i}));
 ctx.data={orders:{count:171},rfqs:{count:48},pending:{count:7},waiting:{count:8},products:{count:12},low_stock:{count:2},needs_payment:{count:4},processing:{count:5},paid:{count:123,amount:145000000},monthly:trend,latest_orders:[{code:'ORD-2026-1234',buyer_name:'Nadia',total:500000,status:'pending',payment_status:'unpaid',created_at:'2026-11-19 14:20:00'}]};
 vm.runInContext('S.adminTab="overview";S.adminData.overview=data;render()',ctx);
 const html=getHtml();
 assert.match(html,/Tren Penjualan/);assert.match(html,/Volume Pesanan/);assert.match(html,/Aktivitas Pesanan Terbaru/);
 assert.equal((html.match(/class="bd-bar bd-bar-/g)||[]).length,24);
 assert.doesNotMatch(html,/Akses Pekerjaan|Periksa Pesanan|Tinjau RFQ|Kelola Stok/);
 assert.match(html,/data-tab="orders"/);
 assert.doesNotMatch(html,/class="bf-order-subnav"/);
 assert.doesNotMatch(html,/data-tab="rfqs"|data-tab="suppliers"/);
});
test('Pesanan hanya satu menu sidebar; tab Pesanan, Pre Order, RFQ / Custom ada di bagian atas konten',()=>{
 const {ctx,getHtml}=setup();
 vm.runInContext('S.adminTab="orders";S.adminData.orders=[];render()',ctx);
 let html=getHtml();
 assert.equal((html.match(/data-tab="orders"/g)||[]).length,2); // sidebar and content tab
 assert.equal((html.match(/data-tab="rfqs"/g)||[]).length,1);
 assert.equal((html.match(/data-tab="suppliers"/g)||[]).length,1);
 assert.match(html,/class="bf-orders-tabs"/);
 assert.doesNotMatch(html,/bf-order-subnav/);
 vm.runInContext('S.adminTab="rfqs";S.adminData.rfqs=[];render()',ctx);
 html=getHtml();assert.match(html,/data-tab="rfqs" aria-selected="true"/);
 assert.match(html,/aria-current="page"[^>]*><svg|data-tab="orders" aria-current="page"/);
 vm.runInContext('S.adminTab="settings";render()',ctx);
 html=getHtml();assert.doesNotMatch(html,/bf-orders-tabs/);
 const css=fs.readFileSync(path.join(ROOT,'public/dashboard-ui.css'),'utf8');
 assert.match(css,/position:sticky!important/);
 assert.match(css,/bf-orders-tab/);
 const code=fs.readFileSync(path.join(ROOT,'public/dashboard-ui.js'),'utf8');
 assert.match(code,/Switch only the main content/);
 assert.match(code,/main.innerHTML=adminContent\(\)/);
});
