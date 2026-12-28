'use strict';
const fs=require('node:fs'),path=require('node:path');
const p=path.resolve(process.env.DB_PATH||path.join(__dirname,'..','db','bless-store.sqlite'));
for(const ext of ['','-wal','-shm'])try{fs.rmSync(p+ext)}catch{}
console.log('Database lokal dihapus. Jalankan npm start untuk membuat database baru.');
