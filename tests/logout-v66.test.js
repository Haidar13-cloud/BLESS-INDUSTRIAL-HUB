'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=(name)=>fs.readFileSync(path.join(__dirname,'../public',name),'utf8');

test('v6.6: tombol Keluar admin terpisah dari menu scroll, selalu terlihat',()=>{
 const ui=read('final-ui.js');
 const css=read('logout-v66.css');
 const html=read('index.html');
 const navStart=ui.indexOf('<div class="bf-admin-nav-scroll"');
 const navEnd=ui.indexOf('</div>\n     <div class="bf-sidebar-foot"',navStart);
 const button=ui.indexOf('data-action="logout" aria-label="Keluar dari akun administrator"',navEnd);
 assert.ok(navStart>0 && navEnd>navStart && button>navEnd,'Logout tidak berada di area menu yang di-scroll');
 assert.match(css,/\.bf-admin-screen \.bf-admin-nav-scroll \{[\s\S]*?overflow-y:\s*auto/);
 assert.match(css,/\.bf-admin-screen \.bf-sidebar-foot \{[\s\S]*?flex:\s*0 0 auto/);
 assert.match(css,/@media \(max-width: 700px\)/);
 assert.equal((ui.match(/class="bf-account-logout" data-action="logout"/g)||[]).length,1,'Satu tombol Keluar admin');
 assert.match(html,/\/logout-v66\.css\?v=66/);
});

test('v6.7: semua login dan daftar menuju beranda, dashboard admin tetap lewat profil',()=>{
 const auth=read('auth-layout.js');
 const app=read('app.js');
 assert.match(auth,/if\(user\.role==='admin'\)\{/);
 assert.match(auth,/go\('\/'\)/);
 assert.doesNotMatch(auth,/go\('\/admin'\)/);
 assert.match(auth,/await blUnifiedLoadCustomer\(\)/);
 assert.match(auth,/f\.getAttribute\('id'\)==='bl-customer-register'/);
 assert.match(app,/if\(a==='logout'\)\{[\s\S]*?go\('\/'\);toast\('Anda telah keluar\.'/);
});
