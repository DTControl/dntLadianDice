const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://127.0.0.1:4322/index.html'); await p.waitForTimeout(1200); await p.addScriptTag({path:''+require('path').join(__dirname,'lib.js')+''});
 const r=await p.evaluate(async()=>{ const o=[]; T.party(2,{'mid:1':'gideon','front:1':'stinger'},null,60);
   const B=T.foe('B'); const g=T.at('mid:1');
   for (let turn=1; turn<=8; turn++) { T.roll({'mid:1':2}); if (turn<=2){ o.push('pre: phase '+state.phase+' usable '+usable(g)+' used '+g.used+' anim '+state.anim+' roll '+JSON.stringify(g.roll)); tapHero(g.id); o.push('sel '+state.selected); hitMonster(B.id);} T.idle(); o.push(`t${state.turn} after use: hp ${B.hp} wk ${B.weaken} hexLvl ${B.hexLvl} doom ${B.doom} dooms ${JSON.stringify(B.dooms)}`); await endTurn(); o.push(`   end: hp ${B.hp} doom ${B.doom}`); }
   // Cursed thunder
   T.party(3,{'mid:1':'gideon','front:1':'kichiro'},null,60); T.roll({'mid:1':2,'front:1':4}); const k=T.at('front:1'), g2=T.at('mid:1'); const C=T.foe('B');
   tapHero(k.id); hitMonster(C.id); tapHero(g2.id); hitMonster(C.id); o.push('cursed thunder: '+state.monsters.map(m=>m.label+' wk'+(m.weaken||0)+' th'+(m.thunder||0)).join(' '));
   return o; });
 console.log(r.join('\n'), errs); await b.close();})();
