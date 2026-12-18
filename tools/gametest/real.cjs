const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
 await p.goto('http://127.0.0.1:4322/index.html'); await p.waitForTimeout(1200); await p.addScriptTag({path:''+require('path').join(__dirname,'lib.js')+''});
 const tap=async(id)=>{ const el=await p.$(`[data-action="tap"][data-id="${id}"]`); if(!el) return 'no el '+id; await el.dispatchEvent('click'); return 'ok'; };
 const hit=async(id)=>{ const el=await p.$(`[data-action="hit"][data-id="${id}"]`); if(!el) return 'no el '+id; await el.dispatchEvent('click'); return 'ok'; };
 const prep=async(level,cells,rolls)=>p.evaluate(({level,cells,rolls})=>{ T.party(level,cells); T.roll(rolls); INSTANT=false; render(); return state.heroes.map(h=>({id:h.id,c:h.row+':'+h.pos,roll:h.roll&&h.roll.action+' '+h.roll.value})); },{level,cells,rolls});
 const foeHp=()=>p.evaluate(()=>state.monsters.map(m=>m.label+(m.shield?'('+m.shield+')':'')+':'+m.hp+(m.weaken?' wk'+m.weaken:'')).join(' '));
 for (const lv of [1,3]) {
  let hs=await prep(lv,{'front:1':'kichiro','mid:1':'stinger'},{'front:1':2,'mid:1':4});
  const k=hs.find(h=>h.c==='front:1').id, s=hs.find(h=>h.c==='mid:1').id;
  console.log('Kichiro L'+lv,'rolls',JSON.stringify(hs));
  console.log(await tap(k), await tap(s)); await p.waitForTimeout(3500);
  console.log('  after boost (real mode):', await foeHp(), await p.evaluate(()=>state.heroes.map(h=>h.name+':'+(h.roll&&h.roll.value)+(h.used?' used':'')).join(' ')+' anim='+state.anim));
  await p.screenshot({path:`${require('os').tmpdir()}/kich_l${lv}.png`});
 }
 // Gideon real mode
 for (const lv of [3,1]) {
  await p.reload(); await p.waitForTimeout(1000); await p.addScriptTag({path:''+require('path').join(__dirname,'lib.js')+''});
  let hs=await prep(lv,{'mid:1':'gideon','front:1':'stinger'},{'mid:1':2});
  const g=hs.find(h=>h.c==='mid:1').id; const B=await p.evaluate(()=>T.foe('B').id);
  console.log('Gideon L'+lv, await tap(g), await hit(B)); await p.waitForTimeout(2500);
  console.log('  after curse orb:', await foeHp());
  // Ult
  hs=await prep(lv,{'mid:1':'gideon','front:1':'stinger'},{'mid:1':0});
  console.log('Gideon ult L'+lv, await tap(g), await hit(B)); await p.waitForTimeout(2500);
  console.log('  after ult:', await p.evaluate(()=>state.monsters.map(m=>m.label+' doom'+m.doom+(m.confused?' conf':'')).join(' ')));
 }
 // Kichiro Rewrite real mode
 let hs=await prep(1,{'front:1':'kichiro','mid:1':'stinger'},{'front:1':0,'mid:1':1});
 const k=hs.find(h=>h.c==='front:1').id, s=hs.find(h=>h.c==='mid:1').id;
 console.log('Rewrite', await tap(k), await tap(s)); await p.waitForTimeout(1500);
 console.log('  picking:', await p.evaluate(()=>state.picking+' '+!!document.querySelector('.rw-table, .rewrite, [data-action="pickSide"]')));
 await p.screenshot({path:require('path').join(require('os').tmpdir(),'rewrite.png')});
 console.log('errors', errs.slice(0,5));
 await b.close();})();
