'use strict';
/* BLESS visual system 5.0 — unified storefront and operations, no duplicate navigation. */

// The original BLESS logo is the only homepage link in the customer header.
function bfHeaderShowSearch(){
  const path=location.pathname||'/';
  return path==='/'||path==='/catalog'||path==='/cart'||path==='/checkout'||path.startsWith('/product/');
}
header = function blessFinalHeader(){
  const query=esc(new URLSearchParams(location.search).get('search')||'');
  const showSearch=bfHeaderShowSearch();
  // The whole store header stays visible. Only customer account pages scroll
  // their header away, just like the administration area.
  const profilePage=location.pathname==='/account'||location.pathname.startsWith('/account/');
  return `<header class="bf-header ${profilePage?'bf-header-static':'bf-header-sticky'}" id="bl-header">
    <div class="bf-header-row ${showSearch?'':'bf-header-row-compact'}">
      <a href="/" data-route class="bf-header-brand" aria-label="Kembali ke beranda BLESS">
        <img src="/assets/logo-bless.png" alt="PT Bless Berkarya Lestari">
      </a>
      ${showSearch?`<div class="bl-search-wrap bf-search-wrap">
        <form id="global-search" class="bf-search" role="search" autocomplete="off">
          <label for="search-box" class="sr-only">Cari produk</label>
          <input id="search-box" type="search" name="search" placeholder="Cari produk, tipe, atau nomor part..." aria-label="Cari produk" aria-expanded="false" aria-controls="bl-search-results" value="${query}">
          <button type="submit" aria-label="Cari" title="Cari">${blIcon('search',21)}</button>
        </form>
        <div class="bl-search-results" id="bl-search-results" role="listbox" hidden></div>
      </div>`:`<div class="bf-header-spacer" aria-hidden="true"></div>`}
      <a class="bf-header-action" href="/cart" data-route title="Keranjang" aria-label="Keranjang">${blIcon('cart',26)}${countCart()?`<span class="bl-cart-count">${countCart()}</span>`:''}</a>
      <button type="button" data-bl="profile" class="bf-header-action" title="Profil" aria-label="Akun saya">${blIcon('user',25)}</button>
    </div>
  </header>`;
};

// Product categories reflect the type of industrial tool, not availability state.
blFilters=function(current='Semua',onHome=false){
 const choices=['Semua','Cutting Tools','Tool Holding','Measuring Tools'];
 return `<div class="bl-filterbar bf-filterbar" aria-label="Kategori produk">${choices.map(key=>`<button class="bl-filter ${current===key?'selected':''}" type="button" data-bl="category" data-cat="${esc(key)}" data-home="${onHome?'1':'0'}" aria-pressed="${String(current===key)}">${esc(key)}</button>`).join('')}</div>`;
};

// Show clear CTA text and keep the brief PO availability badge on product images.
const bfOriginalProductCard=productCard;
productCard=function(p){return bfOriginalProductCard(p).replace(/>PO<\/button>/g,'>Pre Order</button>')};
// The product detail view uses the same explicit wording.
const bfOriginalDetail=detail;
detail=function(){return bfOriginalDetail().replace(/>PO<\/button>/g,'>Pre Order</button>')};

// Former below-grid partner/payment blocks are now centralized in one Zalora-style footer.
blPartnerPayment=function(){return ''};
const bfBrands=[['Emuge Franken','emuge.svg'],['Nawa',''],['Schüssler','']];
const bfPayments=[['QRIS','qris.svg'],['BCA','bca.svg'],['Mandiri','mandiri.svg'],['BRI','bri.svg'],['BNI','bni.svg'],['GoPay','gopay.svg'],['OVO','ovo.svg'],['LinkAja','linkaja.svg']];
const bfCouriers=[['JNE','jne.png'],['J&T Express','jnt.svg'],['Pos Indonesia',''],['Kargo','']];
const bfLogos=list=>`<ul class="ft-logos">${list.map(([name,file])=>`<li>${file?`<img src="/assets/identity/${file}?v=76" alt="${name==='BNI'?'':esc(name)}" loading="lazy">${name==='BNI'?'<b>BNI</b>':''}`:`<span>${esc(name)}</span>`}</li>`).join('')}</ul>`;
footer=function blessFinalFooter(){
 const out='target="_blank" rel="noopener noreferrer"',site='https://www.blessberkaryalestari.co.id/p/';
 return `<footer class="bf-footer ft">
  <div class="bf-footer-inner">
   <section class="ft-brands"><h2>Brand & Mitra Kerja Sama</h2><ul>${bfBrands.map(([name,file])=>`<li>${file?`<img src="/assets/identity/${file}?v=76" alt="${esc(name)}" loading="lazy">`:`<span>${esc(name)}</span>`}</li>`).join('')}</ul></section>
   <div class="ft-columns">
    <section class="ft-company"><a href="/" data-route aria-label="Beranda BLESS"><img src="/assets/logo-bless.png" alt="PT Bless Berkarya Lestari"></a>
     <address>Ruko Saphire Blok BA 08, Summarecon Emerald, Kondangjaya, Karawang Timur, Karawang 41371</address>
     <div class="ft-links"><a href="tel:+622677310409">(0267) 7310-409</a><a href="https://wa.me/628111087355" ${out}>0811-1087-355</a><a href="mailto:andhika@blessberkaryalestari.co.id">andhika@blessberkaryalestari.co.id</a></div></section>
    <section><h3>Layanan Pelanggan</h3><div class="ft-links"><a href="/track" data-route>Lacak pesanan</a><a href="/custom" data-route>Pengajuan custom</a><a href="/regrinding" data-route>Regrinding</a><a href="${site}contact.html" ${out}>Hubungi kami</a></div></section>
    <section><h3>Informasi & Akun</h3><div class="ft-links"><a href="${site}about.html" ${out}>Tentang BLESS</a><a href="${site}products.html" ${out}>Portofolio</a><a href="/account" data-route>Akun saya</a><a href="https://www.linkedin.com/company/bless-berkarya-lestari/" ${out}>LinkedIn</a></div></section>
    <section class="ft-partners"><h3>Metode Pembayaran</h3>${bfLogos(bfPayments)}<h3>Jasa Pengiriman</h3>${bfLogos(bfCouriers)}</section>
   </div>
  </div>
  <div class="ft-bottom"><div><span>© ${new Date().getFullYear()} PT Bless Berkarya Lestari</span><a href="${site}privacy-policy.html" ${out}>Kebijakan privasi</a></div></div>
 </footer><a class="bl-whatsapp-float bf-whatsapp" href="https://wa.me/628111087355" target="_blank" rel="noopener noreferrer" aria-label="Chat dengan BLESS lewat WhatsApp"><span class="bf-wa-caption">Butuh bantuan?<br><b>Chat dengan kami</b></span><span class="bl-whatsapp-symbol"><svg width="25" height="25" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 .8C7.6.8.8 7.6.8 16c0 2.8.8 5.4 2.1 7.7L.7 31l7.6-2c2.3 1.3 4.9 2 7.7 2 8.4 0 15.2-6.8 15.2-15.2C31.2 7.6 24.4.8 16 .8zm0 27.5c-2.4 0-4.7-.6-6.6-1.9l-.5-.3-4.5 1.2 1.2-4.4-.3-.5a12.3 12.3 0 1 1 10.7 5.9zm6.8-9.2c-.4-.2-2.2-1.1-2.5-1.2s-.6-.2-.8.2-.9 1.2-1.1 1.4-.4.3-.8.1c-.4-.2-1.6-.6-3.1-1.9-1.1-1-1.9-2.3-2.1-2.7-.2-.4 0-.6.2-.8.2-.2.4-.5.6-.7.2-.3.3-.5.4-.7.1-.3 0-.5-.1-.7l-1.1-2.6c-.3-.6-.6-.5-.8-.5h-.7c-.2 0-.6.1-.9.4s-1.2 1.2-1.2 2.8 1.2 3.3 1.4 3.5c.2.2 2.4 3.7 5.9 5.2 2.8 1.2 3.5 1.3 4.1 1.2.6-.1 2.2-.9 2.5-1.7.3-.8.3-1.5.2-1.7s-.3-.3-.7-.5z"/></svg></span></a>`;
};

// Operations and storefront share the same logo, typography, borders, colors, and components.
adminHome=function blessFinalAdmin(){
 if(S.me?.role!=='admin')return '<div class="bl-auth-loading">Mengalihkan ke login...</div>';
 const menu=[
  ['overview','Dashboard','package'],['orders','Pesanan','cart'],
  ['products','Produk','tag'],['inventory','Stok','inventory'],['payments','Pembayaran','bank'],
  ['reports','Laporan','file'],
  ['notifications','Notifikasi','bell'],['settings','Pengaturan','settings']
 ];
 const ordersOpen=['orders','rfqs','suppliers'].includes(S.adminTab);
 return `<div class="admin-screen bf-admin-screen">
   <header class="bf-admin-header"><a href="/" data-route class="bf-admin-brand" aria-label="Kembali ke toko BLESS"><img src="/assets/logo-bless.png" alt="PT Bless Berkarya Lestari"></a><div class="bf-admin-header-info"><span>BLESS Industrial Hub</span><strong>Administrasi</strong></div><div class="bf-admin-header-actions"><button type="button" class="bf-admin-avatar" data-action="admin-tab" data-tab="settings" aria-label="Pengaturan akun administrator" title="Pengaturan akun">${blIcon('user',20)}</button></div></header>
   <div class="admin-shell bf-admin-shell"><div class="bf-admin-profile-grid"><aside class="admin-side bf-admin-side" aria-label="Menu administrator">
     <div class="bl-account-id bf-admin-account-id">${blIcon('user',28)}<span><b>${esc(S.me.name||'Administrator')}</b><small>${esc(S.me.email||'')}</small></span></div>
     <div class="bf-admin-nav-scroll" aria-label="Navigasi admin">
     ${menu.map(([key,label,icon])=>`<button type="button" class="${(key==='orders'?ordersOpen:S.adminTab===key)?'active':''}" data-action="admin-tab" data-tab="${key}" ${(key==='orders'?ordersOpen:S.adminTab===key)?'aria-current="page"':''}><span>${esc(label)}</span></button>`).join('')}
     </div>
     <div class="bf-sidebar-foot"><button type="button" class="bf-account-logout" data-action="logout" aria-label="Keluar dari akun administrator">${blIcon('logout',18)}<span>Keluar</span></button></div>
    </aside><main class="admin-main bf-admin-main bl-account-main">${adminContent()}</main></div>
   </div>
  </div>`;
};

// Hide the profile drawer on the admin route, without affecting customer auth.


// Links from Profil Pelanggan open the selected order/RFQ immediately.
// No second reference-number form is needed for an authenticated account.
const bfGoForTracking=go;
go=function(to){
 const u=new URL(String(to),location.origin);
 if(u.pathname==='/track'&&u.searchParams.get('code')&&S.me?.role==='customer'){
  const type=u.searchParams.get('type')==='rfq'?'rfq':'order';
  const code=u.searchParams.get('code'),email=S.me.email;
  S.trackType=type;S.trackParams={code,email,type};S.track=null;
  bfGoForTracking(to);
  return;
 }
 bfGoForTracking(to);
};

// On direct reload of a linked order, the account session may be restored asynchronously.
const bfRenderTracking=render;
let bfTrackPending='';
render=function(){
 bfRenderTracking();
 const q=new URLSearchParams(location.search),code=q.get('code');
 if(location.pathname!=='/track'||!code||S.me?.role!=='customer'||S.track?.result?.code===code)return;
 const type=q.get('type')==='rfq'?'rfq':'order';
 const key=type+':'+code;
 if(bfTrackPending===key)return;
 bfTrackPending=key;
 const email=S.me.email;
 S.trackType=type;S.trackParams={code,email,type};
 api('/api/track?'+new URLSearchParams({type,code,email})).then(result=>{
  bfTrackPending='';
  if(location.pathname==='/track'&&new URLSearchParams(location.search).get('code')===code){S.track=result;render();}
 }).catch(error=>{bfTrackPending='';toast(error.message,true)});
};
