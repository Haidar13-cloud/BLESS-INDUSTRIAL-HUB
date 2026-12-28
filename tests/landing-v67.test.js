'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

function authHarness(){
  const listeners=[];
  const nav=[];
  const calls=[];
  const userByEndpoint={
    '/api/auth/login':{user:{id:1,name:'Admin BLESS',email:'admin@bless.example',role:'admin'}},
    '/api/customer/register':{user:{id:4,name:'Pelanggan Baru',email:'baru@example.com',role:'customer'}},
    '/api/my/orders':{orders:[],rfqs:[]},
    '/api/my/profile':{profile:{name:'Pelanggan Baru'},notifications:[],has_password:true}
  };
  const context={
    S:{me:null,adminTab:'orders',adminData:{reports:{}}},BLS:{},
    render(){},api:async (url,opt)=>{calls.push(url);if(url==='/api/auth/login'&&JSON.parse(opt.body).email==='pelanggan@majuteknik.example')return {user:{id:2,name:'Nadia Prameswari',email:'pelanggan@majuteknik.example',role:'customer'}};return userByEndpoint[url]},
    go:to=>nav.push(to),toast:msg=>{throw Error('Unexpected error: '+msg)},
    location:{pathname:'/login',search:''},URLSearchParams,history:{replaceState(){}},
    FormData:class{constructor(form){this.form=form}entries(){return Object.entries(this.form.values)}},
    document:{
      addEventListener(name,callback){listeners.push({name,callback})},
      contains(){return true},title:'',body:{classList:{add(){},remove(){}}},getElementById(){return null}
    },addEventListener(){},queueMicrotask(){},loadAdmin(){throw Error('Login must not force admin dashboard')}
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../public/auth-layout.js'),'utf8'),context);
  const onSubmit=listeners.find(x=>x.name==='submit').callback;
  return {context,nav,calls,onSubmit};
}

function form(id,values){const button={disabled:false};return {values,button,getAttribute:k=>k==='id'?id:null,querySelector:q=>q==='button[type="submit"]'?button:null}}
function event(target){return {target,preventDefault(){},stopImmediatePropagation(){}}}

test('admin login succeeds and opens the storefront, not the admin dashboard',async()=>{
  const h=authHarness();
  await h.onSubmit(event(form('bl-unified-login',{email:'admin@bless.example',password:'BlessAdmin2026!'})));
  assert.deepEqual(h.nav,['/']);
  assert.equal(h.context.S.me.role,'admin');
  assert.equal(h.context.S.adminTab,'overview');
  assert.deepEqual(h.calls,['/api/auth/login']);
});

test('customer registration opens storefront and loads profile afterward',async()=>{
  const h=authHarness();
  await h.onSubmit(event(form('bl-customer-register',{name:'Pelanggan Baru',email:'baru@example.com',password:'Password1234!',confirm:'Password1234!'})));
  assert.deepEqual(h.nav,['/']);
  assert.equal(h.context.S.me.role,'customer');
  assert.deepEqual(h.calls,['/api/customer/register','/api/my/orders','/api/my/profile']);
});

test('existing customer login opens storefront, not account page',async()=>{
  const h=authHarness();
  await h.onSubmit(event(form('bl-unified-login',{email:'pelanggan@majuteknik.example',password:'BlessPelanggan2026!'})));
  assert.deepEqual(h.nav,['/']);
  assert.equal(h.context.S.me.role,'customer');
  assert.deepEqual(h.calls,['/api/auth/login','/api/my/orders','/api/my/profile']);
});
