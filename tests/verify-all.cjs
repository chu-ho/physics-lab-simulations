'use strict';
const {spawnSync}=require('node:child_process');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
// The projectile verifier imports the mechanics verifier, so each runs once.
const skip=new Set(['verify-all.cjs','verify-mechanics.cjs']);
const files=fs.readdirSync(__dirname).filter(f=>/^verify-.*\.cjs$/.test(f)&&!skip.has(f)).sort();
for(const file of files){
 const result=spawnSync(process.execPath,[path.join(__dirname,file)],{cwd:root,stdio:'inherit'});
 if(result.error)throw result.error;if(result.status!==0)process.exit(result.status||1);
}
console.log('PASS: complete '+(require('../mechanics-models.js').defs.length+3)+'-experiment verification suite ('+files.length+' verifier files).');
