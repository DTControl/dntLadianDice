const { chromium } = require('playwright');
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:390,height:844}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.goto('http://127.0.0.1:4322/index.html'); await p.waitForTimeout(1200); await p.addScriptTag({path:''+require('path').join(__dirname,'lib.js')+''});
 const tests = {
  akumaFireproof: async()=>{ T.party(1,{'front:1':'akuma','front:0':'stinger'}); T.roll({}); T.idle(); const a=T.at('front:1'); const m=T.foe('D'); T.intent(m,'Fire',3,a); const h0=a.hp; await endTurn(); return {akumaHpBefore:h0, after:a.hp, burn:a.burn||0}; },
  akumaBurnFeast: async()=>{ T.party(3,{'front:1':'akuma','mid:1':'stinger'}); const B=T.foe('B'); B.burn=3; T.roll({'front:1':1}); const a=T.at('front:1'); tapHero(a.id); hitMonster(B.id); return {expect:'3 dmg +3 burn feast = 6', hpLost:40-B.hp}; },
  stingerIronHide: async()=>{ T.party(1,{'front:1':'stinger'}); T.roll({}); T.idle(); await endTurn(); const s=T.at('front:1'); return {shieldAtTurnStart:s.shield}; },
  stingerThorns: async()=>{ T.party(3,{'front:1':'stinger'}); T.roll({}); T.idle(); const s=T.at('front:1'); const m=T.foe('B'); T.intent(m,'Sword',2,s); await endTurn(); return {foeHpLost:40-m.hp, expect:'>=1 thorns'}; },
  balasarReflex: async()=>{ T.party(1,{'front:1':'balasar','mid:1':'stinger'}); T.roll({'front:1':2}); const h=T.at('front:1'); tapHero(h.id); hitMonster(T.foe('B').id); return {rollAfter:h.roll.action+' '+h.roll.value, used:h.used, usable:usable(h)}; },
  edgarUndeadBoost: async()=>{ T.party(1,{'front:1':'edgar','mid:1':'stinger'}); T.roll({'front:1':0}); const e=T.at('front:1'); tapHero(e.id); if(state.selected) tapHero(e.id); if(state.placing) placeKeep(); const und=state.heroes.filter(x=>x.undead).length; T.idle(); await endTurn(); T.roll({'front:1':4}); return {undead:und, heavyRollValue:e.roll.value+' (side value 2)', undeadOnField:undeadOnField()}; },
  edgarRaven: async()=>{ T.party(3,{'front:1':'edgar','mid:1':'stinger','front:0':'dundee'},null,1); T.roll({'mid:1':4,'front:0':4}); const s=T.at('mid:1'), d=T.at('front:0'); tapHero(d.id); hitMonster(T.foe('A').id); tapHero(T.at('front:1').id); return {raven:state.raven, foesLeft:livingMonsters().length}; },
  rodrikTide: async()=>{ T.party(1,{'front:1':'rodrik','mid:1':'stinger'}); for (const m of state.monsters) {m.dampen=2;} T.roll({'front:1':0}); const r=T.at('front:1'); const B=T.foe('B'); tapHero(r.id); hitMonster(B.id); return {dampenOnField:12, ultBase:3, hpLostB:40-B.hp}; },
  rodrikDrowning: async()=>{ T.party(3,{'front:1':'rodrik','mid:1':'stinger'}); const B=T.foe('B'); B.dampen=1; T.roll({'front:1':2}); const r=T.at('front:1'); tapHero(r.id); hitMonster(B.id); return {expect:'2+1=3', hpLost:40-B.hp}; },
  kichiroForesight3Direct: async()=>{ T.party(3,{'front:1':'kichiro','mid:1':'stinger'}); for (const m of state.monsters) m.shield=5; T.roll({'front:1':2,'mid:1':4}); const k=T.at('front:1'); tapHero(k.id); tapHero(T.at('mid:1').id); return {hpLost:state.monsters.map(m=>40-m.hp).reduce((a,b)=>a+b), shields:state.monsters.map(m=>m.shield).join(','), expect:'3 hp lost through shields'}; },
  kichiroFriendBoost: async()=>{ // an item Boost from an ally? Booster turns Empower into Boost. Here: ally empower should NOT throw cards
    T.party(1,{'front:1':'kichiro','front:0':'gideon','mid:1':'stinger'}); T.roll({'front:0':1,'mid:1':4}); const g=T.at('front:0'); tapHero(g.id); tapHero(T.at('mid:1').id); return {cardsFromEmpower:state.monsters.map(m=>40-m.hp).reduce((a,b)=>a+b), expect:0}; },
  kaliusAlchemy: async()=>{ T.party(1,{'front:1':'kalius','mid:1':'stinger'}); const B=T.foe('B'); B.tox=2; T.roll({'mid:1':2,'front:1':2}); const k=T.at('front:1'); if(!usable(k)) return {err:'kalius not usable'}; tapHero(k.id); hitMonster(B.id); return {burn:B.burn, tox:B.tox, doom:B.doom, expect:'doom 2'}; },
  kaliusVolatile: async()=>{ T.party(3,{'mid:1':'kalius','front:1':'stinger'}); const B=T.foe('B'); B.burn=2; T.roll({'mid:1':3}); const k=T.at('mid:1'); const r0=k.roll.action+' '+k.roll.value+' '+(k.roll.tags||[]).join('+'); tapHero(k.id); hitMonster(B.id); return {roll:r0, hp:state.monsters.map(m=>m.label+':'+(40-m.hp)).join(' '), zones:JSON.stringify(state.zones), expect:'neighbors take 2'}; },
  dundeeBloodScent: async()=>{ T.party(1,{'front:1':'dundee','mid:1':'stinger'},null,2); T.roll({'front:1':2}); const d=T.at('front:1'); tapHero(d.id); hitMonster(T.foe('B').id); const bonus=d.ultBonus; await endTurn(); T.roll({'front:1':0}); return {ultBonusAfterKill:bonus, ultValueNextTurn:d.roll.value, expect:'6+4=10'}; },
  dundeeScales: async()=>{ T.party(3,{'front:1':'dundee'}); const d=T.at('front:1'); d.hp=d.maxHp-8; T.roll({}); T.idle(); const m=T.foe('B'); T.intent(m,'Sword',2,d); await endTurn(); return {foeHpLost:40-m.hp, expect:'1+2=3'}; },
  laedinaHerGirls: async()=>{ T.party(1,{'front:1':'laedina','front:0':'blueskirt1'}); T.roll({}); T.idle(); const L=T.at('front:1'), g=T.at('front:0'); const m=T.foe('B'); T.intent(m,'Sword',2,L); const l0=L.hp,g0=g.hp; await endTurn(); return {laedinaLost:l0-L.hp, girlLost:g0-g.hp}; },
  laedinaGirlsBuff: async()=>{ T.party(1,{'front:1':'laedina','front:0':'blueskirt1'}); T.roll({'front:0':2}); const g=T.at('front:0'); return {girlRoll:g.roll.action+' '+g.roll.value+' (base 1, expect +2 = 3)', buffed:laeBuffed(g)}; },
  laedinaL3Shield: async()=>{ T.party(3,{'front:1':'laedina'}); T.roll({'front:1':0}); const L=T.at('front:1'); tapHero(L.id); if(state.selected) tapHero(L.id); if(state.placing) placeKeep(); if(state.placing) placeKeep(); return {girls:state.heroes.filter(x=>x!==L).map(x=>x.name+' sh'+x.shield).join(', ')}; },
 };
 const only=process.argv[2]; const out={};
 for (const [n,f] of Object.entries(tests)) { if (only && !only.split(',').includes(n)) continue; errs.length=0;
   try { out[n]=await p.evaluate(`(${f.toString()})()`); } catch(e){ out[n]={EXC:e.message.split('\n')[0]}; }
   if (errs.length) out[n].pageErrors=errs.slice(0,3);
   console.log(n.padEnd(24), JSON.stringify(out[n])); }
 await b.close();})();
