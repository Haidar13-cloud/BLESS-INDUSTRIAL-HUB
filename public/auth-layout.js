'use strict';
/* Unified authentication: one full-page login, server-authorized role routing. */
const blUnifiedOriginalRender = render;
function blUnifiedPage(mode){
 const register=mode==='register';
 const heading=register?'Daftar Akun':'Masuk ke Akun';
 const description=register?'Daftarkan akun Anda untuk memantau pesanan dan pengajuan.':'Masukkan email dan kata sandi untuk melanjutkan.';
 const fields=register?`<label for="bl-register-name">Nama lengkap</label><input id="bl-register-name" type="text" name="name" required minlength="2" maxlength="120" autocomplete="name" placeholder="Nama lengkap">`:'';
 const authAction=register?'<button type="submit" class="bl-auth-primary">Daftar</button>':'<button type="submit" class="bl-auth-primary">Masuk</button>';
 return `<div class="bl-auth-screen"><section class="bl-auth-art"><a href="/" data-route class="bl-auth-brand" aria-label="Beranda BLESS"><img src="/assets/logo-bless.png" alt="Logo PT Bless Berkarya Lestari"></a><div class="bl-auth-promo"><span>PT BLESS BERKARYA LESTARI</span><h1>Industrial Tools<br>for Better Performance.</h1><p>Cutting Tools · Tool Holding · Measuring Tools</p></div><img class="bl-auth-photo" src="/assets/hero-tools.webp" alt="" aria-hidden="true"></section><main class="bl-auth-main"><a class="bl-auth-back" href="/" data-route>← Kembali ke toko</a><div class="bl-auth-card"><span class="bl-auth-eyebrow">BLESS INDUSTRIAL HUB</span><h2>${heading}</h2><p class="bl-auth-intro">${description}</p><form id="${register?'bl-customer-register':'bl-unified-login'}" class="bl-auth-form">${fields}<label for="bl-auth-email">Email</label><input id="bl-auth-email" type="email" name="email" required autocomplete="email" maxlength="180" placeholder="nama@perusahaan.com"><label for="bl-auth-password">Kata sandi</label><input id="bl-auth-password" type="password" name="password" required ${register?'minlength="10" autocomplete="new-password"':'autocomplete="current-password"'} placeholder="Masukkan kata sandi">${register?'<label for="bl-auth-confirm">Ulangi kata sandi</label><input id="bl-auth-confirm" type="password" name="confirm" required minlength="10" autocomplete="new-password" placeholder="Ulangi kata sandi">':''}${authAction}</form><p class="bl-auth-switch">${register?'Sudah punya akun?':'Belum punya akun?'} <a href="${register?'/login':'/register'}" data-route>${register?'Masuk di sini':'Daftar akun'}</a></p></div><p class="bl-auth-bottom">© ${new Date().getFullYear()} PT Bless Berkarya Lestari</p></main></div>`;
}
function blUnifiedShowPage(kind){
 const el=document.getElementById('app'); if(el)el.innerHTML=blUnifiedPage(kind);
 document.title=(kind==='register'?'Daftar Akun':'Masuk Akun')+' | BLESS Industrial Hub';
 document.body.classList.add('bl-auth-view');
}
render=function(){
 if(!S.authReady&&['/admin','/account','/login','/register'].includes(location.pathname)){
  document.getElementById('app').innerHTML='<div class="bl-auth-loading">Memuat...</div>';return;
 }
 const pathname=location.pathname;
 if(pathname==='/login'||pathname==='/register'){
  if(S.me?.role==='admin'||S.me?.role==='customer'){
   // Authenticated visitors always return to the storefront from /login or /register.
   // An administrator can still open /admin from the profile icon.
   history.replaceState({},'', '/');
   document.body.classList.remove('bl-auth-view');
   blUnifiedOriginalRender();
   return;
  }
  blUnifiedShowPage(pathname==='/register'?'register':'login');return;
 }
 if(pathname==='/admin'&&S.me?.role!=='admin'){
  history.replaceState({},'',S.me?.role==='customer'?'/':'/login?next=%2Fadmin');
  if(S.me?.role==='customer'){
   document.body.classList.remove('bl-auth-view');blUnifiedOriginalRender();
  }else blUnifiedShowPage('login');
  return;
 }
 if(pathname==='/account'&&S.me?.role!=='customer'){
  history.replaceState({},'',S.me?.role==='admin'?'/admin':'/login?next=%2Faccount');
  if(S.me?.role==='admin'){
   document.body.classList.remove('bl-auth-view');blUnifiedOriginalRender();
   if(!S.adminData.overview)queueMicrotask(()=>loadAdmin('overview'));
  }else blUnifiedShowPage('login');
  return;
 }
 document.body.classList.remove('bl-auth-view');blUnifiedOriginalRender();
};
async function blUnifiedLoadCustomer(){
 const [orders,pref]=await Promise.all([api('/api/my/orders'),api('/api/my/profile')]);
 S.accountData=orders;S.customerProfile=pref.profile;S.customerNotifications=pref.notifications;
 S.accountHasPassword=pref.has_password;BLS.profileLoadedFor=S.me.email;
}
document.addEventListener('submit',async e=>{
 const f=e.target;if(!['bl-unified-login','bl-customer-register','bl-account-name','bl-account-password'].includes(f.getAttribute('id')))return;
 e.preventDefault();e.stopImmediatePropagation();
 const b=f.querySelector('button[type="submit"]');if(b)b.disabled=true;
 const data=Object.fromEntries(new FormData(f).entries());
 try{
  if(f.getAttribute('id')==='bl-unified-login'||f.getAttribute('id')==='bl-customer-register'){
   if(f.getAttribute('id')==='bl-customer-register'&&data.password!==data.confirm)throw Error('Konfirmasi kata sandi tidak sama.');
   const endpoint=f.getAttribute('id')==='bl-customer-register'?'/api/customer/register':'/api/auth/login';
   const {user}=await api(endpoint,{method:'POST',body:JSON.stringify(data)});
   S.me=user;
   if(user.role==='admin'){
    // Keep admin tools available through the existing profile icon.
    S.adminTab='overview';S.adminData={};
   }
   // After successful sign-in OR registration, show the product storefront.
   // Do not block this redirect while fetching the customer's account history.
   go('/');
   if(user.role==='customer'){
    try{
     await blUnifiedLoadCustomer();
     if(S.me?.email===user.email&&location.pathname==='/account')render();
    }catch(_){ /* The storefront is still usable; profile data can load on demand. */ }
   }
   return;
  }
  if(f.getAttribute('id')==='bl-account-name'){
   await api('/api/my/profile',{method:'POST',body:JSON.stringify({...S.customerProfile,name:data.name})});
   S.me.name=data.name;toast('Profil berhasil disimpan.');render();return;
  }
  if(f.getAttribute('id')==='bl-account-password'){
   await api('/api/customer/password',{method:'POST',body:JSON.stringify(data)});
   toast('Kata sandi berhasil diubah.');f.reset();return;
  }
 }catch(err){toast(err.message,true)}finally{if(b&&document.contains(b))b.disabled=false;}
},true);
addEventListener('popstate',()=>render());
