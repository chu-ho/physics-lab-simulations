'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
function domHarness(html,width=1100,height=760){
 const ids={},contexts=[],downloads=[];
 const context=()=>new Proxy({}, {get(o,k){if(k==='createImageData')return(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h});if(k==='createLinearGradient'||k==='createRadialGradient')return()=>({addColorStop(){}});if(k==='setTransform'||k==='beginPath'||k==='closePath'||k==='fill'||k==='stroke'||k==='setLineDash')return()=>{};return(...args)=>{for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),'canvas '+k+' nonfinite');if(k==='arc')assert.ok(args[2]>=0)}},set(o,k,v){o[k]=v;return true}});
 class Element{constructor(tag='div'){this.tagName=tag;this.children=[];this.listeners={};this.value='';this.textContent='';this.checked=false;this.disabled=false;this.style={setProperty(name,value){this[name]=value}};this.attrs={};this._first={textContent:''};const active=new Set;this.classList={add:x=>active.add(x),remove:x=>active.delete(x),toggle:x=>{if(active.has(x)){active.delete(x);return false}active.add(x);return true}}}set id(v){this._id=v;ids[v]=this}get id(){return this._id}get firstChild(){return this.children[0]||this._first}append(...nodes){this.children.push(...nodes)}replaceChildren(...nodes){this.children=nodes}setAttribute(k,v){this.attrs[k]=v}getBoundingClientRect(){return this.id==='plot'?{width:240,height:118}:{width,height}}getContext(){if(!this.ctx){this.ctx=context();contexts.push(this.ctx)}return this.ctx}addEventListener(k,f){this.listeners[k]=f}setPointerCapture(){}focus(){}click(){this.onclick?.()}showModal(){this.open=true}close(){this.open=false}}
 for(const match of html.matchAll(/<([\w]+)[^>]*\bid="([^"]+)"[^>]*>/g)){const el=new Element(match[1]);el.id=match[2];el.value=(match[0].match(/\bvalue="([^"]*)"/)||[])[1]||'';el.checked=match[0].includes('checked')}
 class TestURL extends URL{static createObjectURL(blob){downloads.push(blob.content);return 'blob:test'}static revokeObjectURL(){}}
 class TestBlob{constructor(parts){this.content=parts.join('')}}
 ids.rate&&(ids.rate.value='1');const sandbox={window:{addEventListener(){}},console,URL:TestURL,URLSearchParams,Blob:TestBlob,Math,devicePixelRatio:1,location:{href:'https://example.test/mechanics.html',search:''},history:{replaceState(){}},requestAnimationFrame(){},ResizeObserver:class{observe(){}},setTimeout(){},document:{getElementById:id=>ids[id],createElement:tag=>new Element(tag),createElementNS:(_,tag)=>new Element(tag),createTextNode:text=>({textContent:text}),addEventListener(){}}};vm.createContext(sandbox);
 // 實驗頁按需載入：測試環境沒有 document.write，experiment-loader.js 會改用這個函式載入全部實驗檔案（等同完整頁面）
 sandbox.__loadScript=file=>vm.runInContext(require('node:fs').readFileSync(require('node:path').join(__dirname,'..',file),'utf8'),sandbox,{filename:file});
 return{sandbox,ids,downloads};
}
// 載入真實 mechanics.html 的全部腳本後畫指定實驗；每個投影的座標都必須是有限值。回傳投影次數。
function drawScene(id,cases){
 const fs=require('node:fs'),html=fs.readFileSync('mechanics.html','utf8'),{sandbox}=domHarness(html);
 for(const m of html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g))vm.runInContext(fs.readFileSync(m[1],'utf8'),sandbox,{filename:m[1]});
 let report;sandbox.__cases=cases;sandbox.__report=r=>{report=r};
 vm.runInContext(`(()=>{selectExperiment(${JSON.stringify(id)},false);let n=0,least=Infinity;
 const original=project;project=a=>{n++;if(a.length!==3||!a.every(Number.isFinite))throw Error('nonfinite point '+JSON.stringify(a));return original(a)};
 for(const c of __cases){Object.assign(params,c);setup(true);for(const at of [0,.25,.5,.75,1]){t=simulation.duration*at;updateUI();const before=n;render();least=Math.min(least,n-before)}}
 project=original;__report({n,least})})()`,sandbox);
 drawScene.leastPerFrame=report.least;return report.n;
}
module.exports={domHarness,drawScene};
