// injected into page: helpers for testing
window.T = {
  SKIP: new Set(['diedT','_procT','sides','items','wards','counters','thrown','pic','portrait','card','look','text','intent','ulog','undoCache']),
  snapU(u){ const o={}; for (const [k,v] of Object.entries(u)) { if (T.SKIP.has(k)) continue; if (v==null||typeof v!=='object') o[k]=v; else if (k==='roll') o.roll=(v.action||'')+':'+v.value+(v.text?'('+v.text+')':''); else if (Array.isArray(v)&&v.length<12) o[k]=JSON.stringify(v); } return o; },
  snap(){ const s={}; for (const h of state.heroes) s['H:'+h.name+'#'+h.id]=T.snapU(h); for (const m of state.monsters) s['F:'+m.label+'#'+m.id]=T.snapU(m); s.zones=JSON.stringify(state.zones||{}); s.pzones=JSON.stringify(state.pzones||{}); s.nHeroes=state.heroes.length; s.nFoes=state.monsters.length; return s; },
  diff(a,b){ const out=[]; for (const k of new Set([...Object.keys(a),...Object.keys(b)])) { const x=a[k], y=b[k]; if (typeof x==='object'||typeof y==='object') { if(!x||!y){out.push(k+(x?' GONE':' NEW'));continue;} const d=[]; for (const f of new Set([...Object.keys(x),...Object.keys(y)])) if (JSON.stringify(x[f])!==JSON.stringify(y[f])) d.push(f+':'+JSON.stringify(x[f])+'>'+JSON.stringify(y[f])); if(d.length) out.push(k.split('#')[0]+' {'+d.join(', ')+'}'); } else if (x!==y) out.push(k+':'+x+'>'+y); } return out; },
  setup(o){ // o: {unit, level, at, allies:[{key,level,at}], foes:[{name,at}], foeHp, gear:{cell:[items]}}
    openTest(); const t=state.test; t.level=o.level||1; t.hpX=1; t.rank=1; t.open='random'; t.gear=o.gear||{};
    const B=testBoard(); B.P={}; B.F={};
    B.P[o.at]={k:'hero',id:o.unit};
    for (const a of o.allies||[]) B.P[a.at]={k:'hero',id:a.key};
    for (const f of o.foes) B.F[f.at]={k:'mon',id:f.name};
    INSTANT=true; startTest();
    // levels of allies
    for (const a of o.allies||[]) { const h=state.heroes.find(x=>x.hero===a.key && `${x.row}:${x.pos}`===a.at); if (h && a.level && a.level!==h.level) T.relevel(h,a.level); }
    for (const m of state.monsters) { m.shield=0; m.hp=m.maxHp=(o.foeHp||40); }
    return state.heroes.find(x=>`${x.row}:${x.pos}`===o.at);
  },
  relevel(h,lv){ const d=HEROES[h.hero]; if(!d.levels[lv]) return; const n=makeMember(h.hero,lv,h.row,h.items||[],h.pos); Object.assign(h,{level:lv,sides:n.sides,maxHp:n.maxHp,hp:n.hp}); },
  force(h,i){ Tray.clear(); state.rolling=false; h.roll={...h.sides[i], side:i+1, thrown:[{side:i+1,kept:true}]}; },
  rollAll(map){ Tray.clear(); state.rolling=false; for (const h of state.heroes) { const i = map[h.id]!=null?map[h.id]:null; if(i==null){ h.roll={action:'Blank',value:0,tags:[],side:4,thrown:[]}; } else { h.forced=i+1; h.roll=rollHero(h); } } if (typeof applyPassives==='function') {} doneRolling(); }
};
T.use = function(h, ally){
  const a=h.roll.action, A=ACTIONS[a]||{}; const tries=[];
  const done=()=>h.used||state.picking||state.placing||state.moving||state.phase==='won';
  tapHero(h.id);
  if (done()) return 'instant';
  if (A.target==='monster') {
    const order=[...livingMonsters()].sort((x,y)=>(x.row==='front'?0:1)-(y.row==='front'?0:1)||Math.abs(x.col-1)-Math.abs(y.col-1));
    for (const m of order){ if(!state.selected) tapHero(h.id); hitMonster(m.id); if (done()) return 'hit '+m.label; }
    return 'NO VALID FOE (warn='+state.warn+')';
  }
  if (A.target==='hero') {
    for (const t of [ally, h, ...livingHeroes()]) { if(!t) continue; if(!state.selected) tapHero(h.id); tapHero(t.id); if (done()) return 'on '+(t===h?'self':t.name); }
    return 'NO VALID ALLY (warn='+state.warn+')';
  }
  tapHero(h.id); if (done()) return 'instant2';
  return 'NOT USED (selected='+state.selected+' warn='+state.warn+' usable='+usable(h)+')';
};
T.foes6=()=>[['front:0','Criminal (Knight)'],['front:1','Criminal (Knight)'],['front:2','Criminal (Knight)'],['back:0','Criminal (Ranger)'],['back:1','Criminal (Ranger)'],['back:2','Criminal (Ranger)']].map(([at,name])=>({at,name}));
T.party=(level, cells, foes, hp)=>{ // cells: {'front:1':'akuma',...}
  openTest(); const t=state.test; t.level=level; t.hpX=1; t.rank=1; t.open='random'; t.gear=t.gear||{};
  const B=testBoard(); B.P={}; B.F={}; for (const [c,k] of Object.entries(cells)) B.P[c]={k:'hero',id:k};
  for (const f of (foes||T.foes6())) B.F[f.at]={k:'mon',id:f.name};
  state.selected=null; state.picking=null; state.placing=null; state.moving=null; INSTANT=true; startTest(); state.selected=null; for (const m of state.monsters){m.shield=0;m.hp=m.maxHp=(hp||40);} return state.heroes;
};
T.at=(c)=>state.heroes.find(x=>`${x.row}:${x.pos}`===c);
T.foe=(lbl)=>state.monsters.find(m=>m.label===lbl);
T.roll=(cellSide)=>{ const map={}; for (const [c,i] of Object.entries(cellSide)){ const h=T.at(c); if(h) map[h.id]=i; } T.rollAll(map); };
T.intent=(m, action, value, target, extra={})=>{ const roll={action, value, side:1, thrown:[], ...extra}; m.intent={...makeIntent(m, roll)}; if (target){ m.intent.targetId=target.id; m.intent.row=target.row; m.intent.cell=`${target.row}:${target.pos}`;} };
T.idle=()=>{ for (const m of state.monsters) m.intent={targetId:null, roll:{action:'Blank',value:0,thrown:[]}}; };
