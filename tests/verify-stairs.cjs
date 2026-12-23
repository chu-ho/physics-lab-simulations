const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync('staircase-projectile.html','utf8'),code=html.match(/<script>([\s\S]*)<\/script>/)[1];new vm.Script(code);const els={};for(const m of html.matchAll(/<([\w]+)[^>]*\bid="([^"]+)"[^>]*>/g)){const tag=m[0];els[m[2]]={value:(tag.match(/\bvalue="([^"]*)"/)||[])[1]||'9.81',checked:tag.includes('checked'),textContent:'',style:{},addEventListener(){},append(){},getBoundingClientRect(){return{width:1100,height:750}},classList:{add(){},remove(){},toggle(){return false}}}}const ctx=new Proxy({}, {get(o,k){return k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{}}});els.scene.getContext=()=>ctx;const sandbox={document:{getElementById:id=>els[id],createElement:()=>({}),addEventListener(){}},window:{devicePixelRatio:1},ResizeObserver:class{observe(){}},requestAnimationFrame(){},console};vm.createContext(sandbox);vm.runInContext(code,sandbox);vm.runInContext('render()',sandbox);
vm.runInContext(`
for(const speed of [1,6,15,30])for(const angle of [0,30,45,90])for(const e of [0,.75,1]){
 $('v').value=speed;$('angle').value=angle;$('bounce').value=e;setup();
 if(!Number.isFinite(p.T)||p.T>30.00001)throw Error('invalid duration');
 for(const seg of p.segments){for(let i=1;i<20;i++){const d=seg.dt*i/20,x=seg.x+seg.vx*d,y=seg.y+seg.vy*d-.5*p.g*d*d;const floor=x<0?p.h:x<p.count*p.size?p.h-(Math.floor(x/p.size)+1)*p.size:0;if(y<floor-1e-6)throw Error('penetration '+JSON.stringify({speed,angle,e,x,y,floor}))}}
 t=p.T;updateUI();render();
}
`,sandbox);console.log('PASS: script, rendering and 48 parameter combinations; no terrain penetration.');
// 「梯緣連線」判斷的階數必須和碰撞計算的第一次落點一致。
vm.runInContext(`
let compared=0;
for(const speed of [1,3.5,6,9,14])for(const angle of [0,20,45,70,85])for(const size of [.5,1,1.3,2])for(const count of [3,10,16]){
 $('v').value=speed;$('angle').value=angle;$('size').value=size;$('count').value=count;setup();
 const first=firstLanding(p),name=first.n>p.count?'地面':'第 '+first.n+' 階';
 if(Math.abs(first.ratio-Math.round(first.ratio))<1e-6)continue;
 if(p.hits[0].name!==name)throw Error('first landing '+JSON.stringify({speed,angle,size,count,hit:p.hits[0].name,name}));compared++;
}
if(compared<290)throw Error('too few cases');
console.log('PASS: first landing step matches collision result in '+compared+' cases.');
`,sandbox);
