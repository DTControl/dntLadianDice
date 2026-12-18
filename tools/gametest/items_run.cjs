const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await p.goto('http://127.0.0.1:4322/index.html'); await p.waitForTimeout(1200); await p.addScriptTag({path:''+require('path').join(__dirname,'lib.js')+''});
 const keys=await p.evaluate(()=>Object.keys(ITEMS)); const only=process.argv[2]?process.argv[2].split(','):null; const rows=[];
 for (const key of keys) { if (only && !only.includes(key)) continue; errs.length=0;
  const r=await p.evaluate(async(key)=>{ try {
   const run=(gear,i)=>{ state.test=state.test||testDefaults(); state.test.gear=gear; const hs=T.party(1,{'front:1':'baltus','mid:1':'dundee','front:0':'akuma'}); const h=T.at('front:1');
     const start={maxHp:h.maxHp,hp:h.hp,shield:h.shield,items:(h.items||[]).join(',')}; const live=liveSides(h).map(s=>(s.label||s.action+' '+s.value)+((s.tags||[]).length?'['+s.tags.join('+')+']':'')+(s.heavy?'H':''));
     if (i==null) return {start,live};
     const ally=T.at('mid:1'); T.roll({'front:1':i,'mid:1':4,'front:0':1}); for (const x of state.heroes) if (x.hp>3) x.hp-=2;
     const rv=h.roll.action+' '+h.roll.value; const s0=T.snap(); const res=h.roll.action==='Blank'?'blank':T.use(h,ally); if(state.picking){pickSide(1);} if(state.placing) placeKeep(); const s1=T.snap();
     return {rv,res,d:T.diff(s0,s1).map(x=>x.replace(/#[^ ]*/,''))}; };
   const base=run({},null), withI=run({'front:1':[key]},null);
   const out={start0:base.start,start1:withI.start,faces:[]};
   for (let i=0;i<6;i++) if (base.live[i]!==withI.live[i]) out.faces.push(i+': '+base.live[i]+' -> '+withI.live[i]);
   const sideIdx=[...new Set([1,...out.faces.map(f=>+f[0])])];
   out.uses=[];
   for (const i of sideIdx) { const a=run({},i), c=run({'front:1':[key]},i); out.uses.push({i, base:a.rv+' '+a.res+' '+a.d.join(' ; '), item:c.rv+' '+c.res+' '+c.d.join(' ; ')}); }
   return out; } catch(e){ return {err:e.message+' '+(e.stack||'').split('\n')[1]}; } },key);
  const meta=await p.evaluate(k=>({name:ITEMS[k].name,rarity:ITEMS[k].rarity,desc:ITEMS[k].desc,mods:JSON.stringify(ITEMS[k].mods)}),key);
  rows.push({key,...meta,...r,errs:[...errs]}); process.stdout.write('.');
 }
 fs.writeFileSync(require('path').join(require('os').tmpdir(),'items_res.json'),JSON.stringify(rows,null,1)); await b.close();})();
