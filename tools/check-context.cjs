#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),routes=require('../docs/routes.json'),{defs}=require('../mechanics-models.js');
const read=file=>fs.readFileSync(path.join(root,file),'utf8'),exists=file=>fs.existsSync(path.join(root,file));
const docs=['AGENTS.md','README.md','docs/CURRICULUM.md','docs/QA.md','docs/ARCHITECTURE.md','docs/PHYSICS.md','docs/WORKFLOWS.md','docs/EXPERIMENTS.md','docs/DECISIONS.md','docs/HISTORY.md','docs/plans/INDEX.md','docs/plans/TEMPLATE.md'];
let references=0;
for(const file of docs){assert.ok(exists(file),'missing '+file);for(const m of read(file).matchAll(/\[[^\]]*\]\(([^)]+)\)/g)){const target=m[1].replace(/^<|>$/g,'');if(/^(https?:|#)/.test(target))continue;const resolved=path.resolve(root,path.dirname(file),target.split(/[?#]/)[0]);assert.ok(fs.existsSync(resolved),`${file}: broken link ${target}`);references++}}
for(const [key,t]of Object.entries(routes.tasks)){assert.ok(t.purpose&&Array.isArray(t.sources)&&Array.isArray(t.read)&&Array.isArray(t.checks),key+' malformed');for(const file of [...t.sources,...t.read])assert.ok(exists(file),key+' missing '+file);for(const symbol of t.symbols)assert.ok(t.sources.some(f=>read(f).replace(/\s+/g,'').includes(symbol.replace(/\s+/g,''))),key+' stale symbol '+symbol)}
for(const [alias,target]of Object.entries(routes.aliases))assert.ok(routes.tasks[target]||defs.some(d=>d.id===target),alias+' unknown alias target');
assert.equal(new Set(defs.map(d=>d.id)).size,defs.length,'duplicate experiment IDs');
for(const d of defs){assert.ok(new RegExp(`(?:add|M\\.register)\\(\\s*'${d.id}'`).test(read(d.source||'mechanics-models.js')),d.id+' missing model anchor');assert.ok(read('assets/mechanics-scenes.js').includes(`case '${d.kind}':`),d.id+' missing scene');}
for(const [id,files]of Object.entries(routes.modelDependencies||{})){const d=defs.find(d=>d.id===id);assert.ok(d,id+' unknown dependency route');const entry=require(path.join(root,'assets/catalog.js')).MechanicsCatalog.find(e=>e.id===id);assert.ok(entry,id+' missing from assets/catalog.js');for(const file of files){assert.ok(exists(file),file+' missing model dependency');assert.ok(entry.files.indexOf(file)>=0&&entry.files.indexOf(file)<entry.files.indexOf(d.source),'catalog dependency load order '+id);}}
for(const d of routes.legacy){assert.ok(exists(d.entry),d.id+' entry missing');assert.ok(routes.tasks[d.task],d.id+' task missing')}
for(const [id,file]of Object.entries(routes.entryOverrides)){assert.ok(defs.some(d=>d.id===id),id+' unknown override');assert.ok(exists(file),file+' missing');assert.ok(read(file).includes('experiment='+id),file+' wrong redirect')}
// Exercise real CLI output, including a shared kind, legacy, Chinese alias,
// task route, and invocation from a directory outside the repo.
for(const args of [['--list'],['bungee'],['damped'],['basic-waves'],['階梯'],['--task','chart'],['--task','long-plan']]){const result=spawnSync(process.execPath,[path.join(__dirname,'context.cjs'),...args],{cwd:path.dirname(root),encoding:'utf8'});assert.equal(result.status,0,result.stderr);assert.ok(result.stdout.length>30)}
// README 的驗證說明只寫會被檢查的模型數；參數組合數與日期以執行輸出和 docs/QA.md 的紀錄為準，避免每次新增實驗都過時。
{const readme=fs.readFileSync(path.join(root,'README.md'),'utf8');assert.ok(readme.includes('目前 '+defs.length+' 個'),'README.md 驗證段落的模型數過時：應為「目前 '+defs.length+' 個」');assert.ok(!/全部通過）|\d+ 組參數組合/.test(readme),'README.md 不要寫死通過日期或參數組合數');}
{const index=read('docs/EXPERIMENTS.md');for(const d of defs)assert.ok(index.includes('experiment='+d.id+')')||index.includes('(../'+d.id+'.html)'),'docs/EXPERIMENTS.md 缺少實驗 '+d.id);}
const unknown=spawnSync(process.execPath,[path.join(__dirname,'context.cjs'),'not-a-real-task'],{encoding:'utf8'});assert.equal(unknown.status,1);
console.log(`PASS: ${docs.length} documents, ${references} local links, ${Object.keys(routes.tasks).length} task routes, ${defs.length} model/scene mappings, entry redirects and CLI routing.`);
