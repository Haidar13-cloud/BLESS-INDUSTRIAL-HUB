'use strict';
const fs=require('node:fs'),path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const root=path.resolve(__dirname,'..');
if(fs.existsSync(path.join(root,'.env'))&&process.loadEnvFile)process.loadEnvFile(path.join(root,'.env'));
const source=path.resolve(process.env.DB_PATH||path.join(root,'db','bless-store.sqlite'));
if(!fs.existsSync(source)){console.error('Database belum ada. Jalankan npm start dahulu.');process.exit(1)}
const dir=path.join(root,'backups');fs.mkdirSync(dir,{recursive:true});
const stamp=new Date().toISOString().replace(/[:.]/g,'-');
const filename=path.join(dir,'bless-backup-'+stamp+'.sqlite');
const db=new DatabaseSync(source);try{db.exec("VACUUM INTO '"+filename.replaceAll("'","''")+"'");console.log('Backup disimpan:',filename)}finally{db.close()}
