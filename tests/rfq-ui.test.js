'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const ROOT=path.join(__dirname,'..');
test('RFQ UI: tombol admin dan pembeli mengikuti pihak yang harus bertindak; selesai tidak dapat ditawar kembali',()=>{
 let html='';const app={set innerHTML(v){html=v},get innerHTML(){return html}};
 const loc={pathname:'/admin',search:''};
 const dummy={textContent:'',className:'',classList:{add(){},remove(){},toggle(){}},dataset:{},getAttribute(){},setAttribute(){}};
 const doc={querySelector(s){return s==='#app'?app:dummy},getElementById(s){return s==='app'?app:dummy},querySelectorAll(){return []},addEventListener(){},body:{classList:{add(){},remove(){},toggle(){}}}};
 const ctx={console,document:doc,location:loc,localStorage:{getItem(k){return k==='bless_cart_v2'?'{}':'[]'},setItem(){},removeItem(){}},history:{replaceState(_,__,p){const v=new URL(p,'http://localhost');loc.pathname=v.pathname;loc.search=v.search},pushState(_,__,p){const v=new URL(p,'http://localhost');loc.pathname=v.pathname;loc.search=v.search}},fetch:async()=>({ok:true,json:async()=>({})}),Date,Intl,URL,URLSearchParams,setTimeout,clearTimeout,setInterval(){},queueMicrotask(){},addEventListener(){},scrollTo(){}};
 vm.createContext(ctx);
 for(const f of ['app.js','operations.js','redesign.js','auth-layout.js','final-ui.js','rfq-flow.js'])vm.runInContext(fs.readFileSync(path.join(ROOT,'public',f),'utf8'),ctx);
 const common={id:1,code:'RFQ-2026-TEST1',created_at:'2026-11-19 12:00:00',name:'Nadia',email:'customer@example.test',company:'PT Test',phone:'0812',title:'Custom End Mill',category:'Cutting Tools',specifications:'Ø12 mm',quantity:5,design_revision:1,files:[],messages:[],quote_history:[],order:null};
 const quote={version:1,amount:1000000,lead_days:14,notes:'Sesuai drawing',status:'sent',design_revision:1,expires_at:'2026-12-21T00:00:00.000Z',created_at:'2026-11-20 12:00:00'};
 const rows=[{...common,status:'new',awaiting_party:'admin'},
  {...common,id:2,code:'RFQ-2026-TEST2',status:'quoted',awaiting_party:'customer',quote,quote_history:[quote]},
  {...common,id:3,code:'RFQ-2026-TEST3',status:'accepted',awaiting_party:'none',quote:{...quote,status:'accepted'},quote_history:[{...quote,status:'accepted'}],order:{code:'SO-2026-ABCD',status:'pending',payment_status:'unpaid'}},
  {...common,id:4,code:'RFQ-2026-TEST4',status:'rejected',awaiting_party:'none'},
  {...common,id:5,code:'RFQ-2026-TEST5',status:'review',awaiting_party:'customer',messages:[{sender:'admin',body:'Ukuran akhir?',created_at:'2026-11-20'}]}];
 ctx.rows=rows;
 vm.runInContext(`S.authReady=true;S.me={id:1,role:'admin',name:'Administrator',email:'admin@bless.example'};S.adminTab='rfqs';S.adminData.rfqs=rows;render()`,ctx);
 assert.match(html,/Perlu aksi BLESS/);assert.match(html,/Menunggu pelanggan/);
 assert.match(html,/Tinjau RFQ/);assert.match(html,/Lihat Penawaran/);assert.match(html,/Lihat Pesanan/);assert.match(html,/Lihat Riwayat/);assert.match(html,/Lihat Klarifikasi/);
 assert.doesNotMatch(html,/Tinjau \/ Tawar/);
 const mClosed=vm.runInContext('rfqModal(rows[2])',ctx);assert.doesNotMatch(mClosed,/id="quote-form"/);assert.match(mClosed,/Sales Order telah dibuat/);
 const mPending=vm.runInContext('rfqModal(rows[1])',ctx);assert.doesNotMatch(mPending,/id="quote-form"/);
 const mNew=vm.runInContext('rfqModal(rows[0])',ctx);assert.match(mNew,/id="quote-form"/);
 const mWaiting=vm.runInContext('rfqModal(rows[4])',ctx);assert.doesNotMatch(mWaiting,/id="quote-form"/);
 const cPending=vm.runInContext('trackDetail(rows[1],true)',ctx);assert.match(cPending,/quote-accept/);assert.match(cPending,/quote-revision/);
 const cClosed=vm.runInContext('trackDetail(rows[2],true)',ctx);assert.doesNotMatch(cClosed,/quote-accept|quote-revision|quote-reject/);assert.match(cClosed,/Lihat Pesanan/);
 const cClarify=vm.runInContext('trackDetail(rows[4],true)',ctx);assert.match(cClarify,/id="op-rfq-message"/);assert.doesNotMatch(cClarify,/quote-accept/);
 ctx.rows.push({...common,id:6,status:'quoted',quote:{...quote,expires_at:'2020-01-01T00:00:00.000Z'},quote_history:[quote],awaiting_party:'admin'});
 const cExpired=vm.runInContext('trackDetail(rows[5],true)',ctx);assert.doesNotMatch(cExpired,/quote-accept|quote-revision|quote-reject/);
 const aExpired=vm.runInContext('rfqModal(rows[5])',ctx);assert.match(aExpired,/Perbarui penawaran/);assert.match(aExpired,/id="quote-form"/);
});
