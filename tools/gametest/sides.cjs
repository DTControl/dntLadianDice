const { chromium } = require('playwright'); const fs=require('fs');
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text())});
 await p.goto('http://127.0.0.1:4322/index.html'); await p.waitForTimeout(1200);
 await p.addScriptTag({path:''+require('path').join(__dirname,'lib.js')+''});
 const units = await p.evaluate(()=>Object.keys(HEROES).map(k=>({k,cat:HEROES[k].category,levels:Object.keys(HEROES[k].levels).filter(l=>HEROES[k].levels[l]&&HEROES[k].levels[l].sides&&HEROES[k].levels[l].sides.length)})));
 const only = process.argv[2]? process.argv[2].split(','):null;
 const rows=[];
 for (const u of units) { if (only && !only.includes(u.k)) continue;
  for (const lv of u.levels) for (let i=0;i<6;i++) {
   errs.length=0;
   const r = await p.evaluate(({k,lv,i})=>{
    try {
     const foes=[['front:0','Criminal (Knight)'],['front:1','Criminal (Knight)'],['front:2','Criminal (Knight)'],['back:0','Criminal (Ranger)'],['back:1','Criminal (Ranger)'],['back:2','Criminal (Ranger)']].map(([at,name])=>({at,name}));
     const go=(at,allyAt)=>{ const h=T.setup({unit:k,level:+lv,at,allies:[{key:(k==='stinger'?'dundee':'stinger'),at:allyAt},{key:(k==='akuma'?'baltus':'akuma'),at:'front:0'}],foes}); if(!h) return null; const ally=state.heroes.find(x=>x!==h&&x.hero===(k==='stinger'?'dundee':'stinger')); const ak=state.heroes.find(x=>x.hero===(k==='akuma'?'baltus':'akuma')&&x!==h);
       const map={}; map[h.id]=i; if(ally) map[ally.id]=4; if(ak) map[ak.id]=(k==='akuma'?3:1); T.rollAll(map); for (const x of state.heroes){ if(x.hp>3){x.hp-=2;} } return {h,ally}; };
     let g=go('front:1','mid:1'); if(!g) return {err:'no unit'};
     if (!usable(g.h) && g.h.roll.action!=='Blank') g=go('mid:1','front:1');
     const h=g.h; const side=h.sides[i]; const label=side.label||(side.action+' '+side.value);
     if (side.action==='Blank') return {label,res:'blank'};
     const s0=T.snap(), L0=state.log.length;
     const res=T.use(h,g.ally);
     // finish pickers
     let extra='';
     if (state.picking) { const t=hero(state.picking); const n= t ? t.sides.findIndex(s=>s.action==='Damage')+1 : 1; pickSide(n||1); extra=' picked'; }
     if (state.placing) { placeKeep(); extra+=' placed'; }
     const s1=T.snap(); const log1=state.log.slice(L0);
     const L1=state.log.length; const usedOk=h.used;
     try{ endTurn(); }catch(e){ return {label,res,err:'endTurn: '+e.message+' '+e.stack.split('\n')[1]} }
     const s2=T.snap(); const log2=state.log.slice(L1).filter(l=>/Doom|doom|poison|burn|Regen|regen|Thorn|Retribution|shield|Shield|Bleed|card|Foresight/i.test(l));
     return {label,act:side.action,tags:(side.tags||[]).join('+'),res:res+extra,used:usedOk,d1:T.diff(s0,s1),log1,d2:T.diff(s1,s2).filter(x=>/^F|^H/.test(x)).slice(0,8),log2:log2.slice(0,8)};
    } catch(e){ return {err:e.message+' @ '+(e.stack||'').split('\n').slice(1,3).join(' | ')} }
   },{k:u.k,lv,i});
   r.unit=u.k; r.lv=lv; r.i=i; r.errs=[...errs]; rows.push(r);
   process.stdout.write('.');
  }
 }
 fs.writeFileSync(process.argv[3]||require('path').join(require('os').tmpdir(),'sides.json'),JSON.stringify(rows,null,1));
 await b.close();})();
