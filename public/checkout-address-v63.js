'use strict';
// Confirm the shipping identity when beginning checkout, then persist it to the
// customer's account. The store stays accessible immediately after sign-in.
(function(){
 const baseCheckout=checkout;
 checkout=function(){
  const content=baseCheckout();
  if(location.pathname!=='/checkout'||S.me?.role!=='customer'||S.pvDeliveryConfirmed)return content;
  const p=S.customerProfile||{};
  const ready=!!S.customerProfile;
  const popup=`<div class="bl-delivery-backdrop" role="presentation">
   <section class="bl-delivery-dialog" role="dialog" aria-modal="true" aria-labelledby="bl-delivery-title">
    <div class="bl-delivery-head"><div><span class="bl-delivery-step">INFORMASI PENGIRIMAN</span><h2 id="bl-delivery-title">Konfirmasi data penerima</h2></div><button type="button" class="bl-delivery-x" data-bl-delivery="back" aria-label="Kembali ke keranjang">×</button></div>
    ${ready?`<p class="bl-delivery-lead">Lengkapi atau periksa alamat sebelum melanjutkan ke pembayaran. Data tersimpan otomatis di profil pelanggan.</p>
    <form id="bl-checkout-address-form" class="bl-delivery-form">
      <label>Nama penerima <span>*</span><input name="name" value="${esc(S.me.name||'')}" required maxlength="120" autocomplete="name"></label>
      <label>Nomor WhatsApp / telepon <span>*</span><input name="phone" type="tel" value="${esc(p.phone||'')}" maxlength="35" placeholder="08xxxxxxxxxx" required autocomplete="tel"></label>
      <label>Nama perusahaan <small>(opsional)</small><input name="company" value="${esc(p.company||'')}" maxlength="160" placeholder="Nama perusahaan Anda"></label>
      <label>Alamat pengiriman lengkap <span>*</span><textarea name="default_address" required maxlength="600" rows="4" placeholder="Jalan, nomor bangunan, kecamatan, kota, provinsi, kode pos" autocomplete="street-address">${esc(p.default_address||'')}</textarea></label>
      <p class="bl-delivery-error" role="alert" hidden></p>
      <div class="bl-delivery-actions"><button type="button" class="outline-button" data-bl-delivery="back">Kembali</button><button type="submit" class="navy-button">Simpan & lanjut bayar</button></div>
    </form>`:`<p class="bl-delivery-lead">Memuat alamat tersimpan...</p>`}
   </section>
  </div>`;
  return content.replace('</main>',popup+'</main>');
 };
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-bl-delivery]');if(!b)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(b.dataset.blDelivery==='back')go('/cart');
 },true);
 document.addEventListener('submit',async e=>{
  const f=e.target;if(f.id!=='bl-checkout-address-form')return;
  e.preventDefault();e.stopImmediatePropagation();
  const submit=f.querySelector('[type="submit"]');const feedback=f.querySelector('.bl-delivery-error');
  if(submit)submit.disabled=true;
  try{
   const d=Object.fromEntries(new FormData(f).entries());
   const result=await api('/api/my/profile',{method:'POST',body:JSON.stringify(d)});
   S.customerProfile={...S.customerProfile,...result.profile};
   S.me.name=d.name;S.pvDeliveryConfirmed=true;
   render();
  }catch(err){if(feedback){feedback.textContent=err.message||'Data belum berhasil disimpan.';feedback.hidden=false;}else toast(err.message,true)}
  finally{if(submit&&document.contains(submit))submit.disabled=false;}
 },true);
})();
