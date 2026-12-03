/* Direct, save-isolated art preview in Chapter V's final arena. */
(() => {
 if(location.hash!=='#wraith-demo') return;

 const chapter=4, stage=9;
 // Higgsfield-Cast-v1: 16 poses, 4 columns, each held for 160 ms.
 const cellWidth=384, cellHeight=320, cols=4, poses=16, hold=.16;
 const absorb=11*hold, cycle=6.2, scale=.7;
 const walkPoses=14, walkHold=.1;
 const sheet=new Image();
 sheet.src='assets/bosses/threefold-wraith/teal-cast.png';
 const walkSheet=new Image();
 walkSheet.src='assets/bosses/threefold-wraith/teal-float-walk-matched.png';
 const shadowSheet=new Image();
 shadowSheet.src='assets/bosses/threefold-wraith/chasing-shadow.png';
 const recallSheet=new Image(), recallPool=new Image();
 recallSheet.src='assets/bosses/threefold-wraith/recall-gesture.png';
 recallPool.src='assets/bosses/threefold-wraith/recall-pool.png';
 const recallReady=()=>recallSheet.naturalWidth===cols*cellWidth&&recallSheet.naturalHeight===4*cellHeight&&recallPool.naturalWidth>0;
 const recallTiming={
  windup:.45,palmOpen:.72,pullStart:.98,pullEnd:1.8,handRest:3.65,
  poolStart:.48,poolOpen:1.2,riseStart:1.3,stand:2.3,poolClosed:3.1
 };
 const recallStagger=.08;
 const recallSlots=[[-264,48],[-96,72],[96,88],[-432,240],[-288,248],[-112,248],[64,248]];
 const recallHover={raised:1.45,lowering:1.95,settled:3.65};
 const firstAction=new URLSearchParams(location.search).get('wraith');
 const practice=firstAction==='fight';
 const walkReady=()=>walkSheet.naturalWidth===cellWidth*cols&&walkSheet.naturalHeight===cellHeight*4;
 const shadowReady=()=>shadowSheet.naturalWidth===8*176&&shadowSheet.naturalHeight===3*80;
 const shadowWindup=.52, shadowLife=3.4, shadowTravelLimit=370, shadowSpeed=190, shadowReach=15;
 const shadowScale=2;
 // The first 14 cells loop at 5 ticks each. The remaining cells play once at 60 Hz.
 const shadowBiteEnds=[4,7,11,16,21,27];
 const panel=document.createElement('section');
 panel.id='wraith-preview';
 panel.setAttribute('aria-label','Threefold Wraith encounter preview');
 const title=document.createElement('strong');
 title.textContent='Threefold Wraith';
 const replay=document.createElement('button');
 replay.type='button';
 replay.textContent='Replay cast';
 replay.disabled=true;
 const walk=document.createElement('button');
 walk.type='button';
 walk.textContent='Float walk';
 walk.disabled=true;
 const chase=document.createElement('button');
 chase.type='button';
 chase.textContent='Chasing Shadow';
 chase.disabled=true;
 const recallButton=document.createElement('button');
 recallButton.type='button';
 recallButton.textContent='Recall the Undead';
 recallButton.disabled=true;
 const reset=document.createElement('button');
 reset.type='button';
 reset.textContent='Reset arena';
 reset.disabled=true;
 const status=document.createElement('span');
 status.textContent='Loading boss preview…';
 if(practice){
  document.title='Threefold Wraith · Boss Practice';
  reset.textContent='Restart fight';
  panel.append(title,reset,status);
 }else panel.append(title,walk,replay,chase,recallButton,reset,status);
 document.body.append(panel);

 let arena=null, boss=null, lamp=null, castAt=0, drained=false;
 let homeX=0, walkAt=null, walkFacing=1, shadow=null;
 let recall=null;
 let nextSpell=0, nextActionAt=0;
 const recallEnemies=new Set();
 const active=()=>arena!==null&&W===arena&&S.scene==='stage'&&S.chapter===chapter&&S.stage===stage&&S.lamps.includes(lamp);
 function replayCast(delay=0){
  shadow=null;
  recall=null;
  walkAt=null;
  boss.x=homeX;
  lamp.out=0;
  lamp.tele=0;
  lamp.relit=0;
  drained=false;
  castAt=S.t+delay;
 }
 function startWalk(){
  replayCast();
  walkAt=S.t;
  walkFacing=1;
 }
 function startRecall(){
  // An explicit replay replaces the previous group and any shots still aimed at it.
  if(recallEnemies.has(S.lock)){ S.lock=null; S.typed=0; }
  mobs=mobs.filter(m=>!recallEnemies.has(m));
  arrows=arrows.filter(a=>!recallEnemies.has(a.target));
  recallEnemies.clear();
  replayCast();
  // Two rows in the final arena keep every pool and silhouette visible.
  const nearestFirst=[...recallSlots].sort(([ax,ay],[bx,by])=>Math.hypot(ax,ay)-Math.hypot(bx,by));
  const targets=nearestFirst.map(([dx,dy],index)=>({
   x:boss.x+dx,y:boss.y+dy,delay:index*recallStagger
  })).sort((a,b)=>a.y-b.y);
  recall={targets,face:-1,since:S.t,level:cellAt(W,boss.x,boss.y).level};
 }
 const recallAge=()=>S.t-recall.since-recallTiming.windup;
 function easeBetween(value,start,end){
  const amount=Math.max(0,Math.min(1,(value-start)/(end-start)));
  return amount*amount*(3-2*amount);
 }
 function recallFrame(time){
  // The first nine poses raise the palm. The remaining seven draw it inward.
  const {windup,palmOpen,pullStart,pullEnd,stand,handRest}=recallTiming;
  const raise=8*easeBetween(time,-windup,palmOpen);
  const pull=7*easeBetween(time,pullStart,pullEnd);
  const hold=1-easeBetween(time,stand,handRest);
  return Math.round((raise+pull)*hold);
 }
 function startShadow(){
  replayCast();
  // The floating boss is over a solid prop. Launch on the adjacent floor on the player's side.
  const level=cellAt(W,boss.x,boss.y).level;
  const toward=Math.atan2(P.y-boss.y,P.x-boss.x);
  const entry=[0,1,-1,2,-2,3,-3,4].map(turn=>{
   const angle=toward+turn*Math.PI/4;
   return {x:boss.x+Math.cos(angle)*T*.8,y:boss.y+Math.sin(angle)*T*.8};
  }).find(({x,y})=>canStand(W,x,y,level,false));
  if(!entry) return;
  shadow={...entry,phase:'windup',since:S.t,distanceTraveled:0,
   level,face:P.x<entry.x?-1:1,slot:toward};
 }
 function restart(){
  if(S.chapter!==chapter||!stageMaps[stage]) enterChapter(chapter);
  enterStage(stage);
  recallEnemies.clear();
  S.card=null; S.cardQ=[]; S.cardHold=null; S.cardAfter=0;
  S.hint=null; S.tq=[]; S.msgT=0; S.waveFlashT=0;
  S.wave=DEF().stages[stage].waves.length-1;
  S.spawnQ=[]; S.obj=null; S.gutGap=0; S.supT=Infinity;
  mobs=mobs.filter(m=>m.door);
  const row=W.def.d.findIndex(line=>line.includes('b'));
  const col=W.def.d[row].indexOf('b');
  boss={x:(col+.5)*T,y:(row+.5)*T};
  homeX=boss.x;
  lamp=S.lamps.reduce((nearest,candidate)=>
   Math.hypot(candidate.x-boss.x,candidate.y-boss.y)<
   Math.hypot(nearest.x-boss.x,nearest.y-boss.y)?candidate:nearest);
  arena=W;
  if(practice){
   const enemy=spawnMob('T3');
   Object.assign(enemy,boss,{level:cellAt(W,boss.x,boss.y).level,wraithPractice:true,
    label:'Threefold Wraith',hp:5,maxHp:5,previewPlateLift:187,snuffGlow:true,afx:null});
   boss=enemy;
   S.ward=S.maxWard;
   nextSpell=0;
   S.taught.hp=1;
   for(const unit of Object.values(HINT_UNIT)) S.taught['hint:'+unit.kind]=1;
   S.card=null; S.cardQ=[]; S.hint=null;
   beginFightWalk();
  }else if(firstAction==='recall'&&recallReady()) startRecall();
  else if(firstAction==='shadow'&&shadowReady()) startShadow();
  else if(firstAction==='float'&&walkReady()) startWalk();
  else replayCast(1.1);
  walk.disabled=!walkReady();
  chase.disabled=!shadowReady();
  recallButton.disabled=!recallReady();
  replay.disabled=false;
 }
 function beginFightWalk(){
  startWalk();
  nextActionAt=S.t+4;
 }
 function advanceFight(){
  if(walkAt===null){
   beginFightWalk();
   return;
  }
  const spell=nextSpell;
  nextSpell=(nextSpell+1)%3;
  if(spell===0){
   startShadow();
   nextActionAt=S.t+5.5;
  }else if(spell===1&&![...recallEnemies].some(enemy=>!enemy.dead)){
   startRecall();
   nextActionAt=S.t+5;
  }else{
   replayCast();
   nextActionAt=S.t+5;
  }
 }
 reset.onclick=()=>{restart();reset.blur();};
 replay.onclick=()=>{if(!active()) restart();replayCast();replay.blur();};
 if(practice) window.addEventListener('keydown',event=>{
  if(S.scene!=='summary'||arena!==W||event.key.toLowerCase()!=='r') return;
  event.preventDefault();
  event.stopImmediatePropagation();
  restart();
 },true);
 walk.onclick=()=>{if(!active()) restart();startWalk();walk.blur();};
 chase.onclick=()=>{if(!active()) restart();startShadow();chase.blur();};
 recallButton.onclick=()=>{if(!active()) restart();startRecall();recallButton.blur();};

 function finishShadowAttack(phase,result){
  shadow.phase=phase;
  shadow.since=S.t;
  status.textContent=result;
 }

 function tickShadow(dt){
  const age=S.t-shadow.since;
  if(shadow.phase==='windup'){
   status.textContent='Chasing Shadow · Move or sprint to escape';
   if(age>=shadowWindup){
    shadow.phase='pursuit';
    shadow.since=S.t;
   }
   return;
  }
  if(shadow.phase==='pursuit'){
   if(age>=shadowLife){
    finishShadowAttack('fade','Shadow dissolved · Its time ran out');
    return;
   }
   const dx=P.x-shadow.x, dy=P.y-shadow.y;
   const distance=Math.hypot(dx,dy);
   if(distance>2) shadow.slot=Math.atan2(-dy,-dx);
   const clear=shadow.level===P.level&&losClear(W,shadow.x,shadow.y,P.x,P.y,shadow.level);
   const [aimX,aimY]=clear?[dx,dy]:flowStep(W,shadow);
   const aimDistance=Math.hypot(aimX,aimY);
   if(aimDistance){
    const remaining=shadowTravelLimit-shadow.distanceTraveled;
    const step=Math.min(shadowSpeed*dt,remaining,clear?distance:Infinity)/aimDistance;
    if(Math.abs(aimX)>aimDistance*.16) shadow.face=Math.sign(aimX);
    const {x,y}=shadow;
    moveEntity(W,shadow,aimX*step,aimY*step,4,false);
    shadow.distanceTraveled+=Math.hypot(shadow.x-x,shadow.y-y);
   }
   status.textContent='Chasing Shadow · Sprint with Shift';
   if(P.level!==shadow.level||S.drownT>0||Math.hypot(P.x-shadow.x,P.y-shadow.y)>shadowReach){
    if(shadow.distanceTraveled>=shadowTravelLimit-1e-6){
     finishShadowAttack('fade','Shadow dissolved · You escaped its range');
    }
    return;
   }
   if(S.iframe>0){
    finishShadowAttack('fade','Shadow dissolved · Bite evaded');
    return;
   }
   shadow.x=P.x;
   shadow.y=P.y;
   finishShadowAttack('bite','Chasing Shadow · Bitten');
   if(loseWard('Chasing Shadow',10)) return;
   S.iframe=nodeIframe();
   S.combo=0;
   S.flash=.32;
   S.shake=5;
   const shove=14/(distance||1);
   moveEntity(W,P,distance?dx*shove:shadow.face*14,distance?dy*shove:0,13,false);
   sSwing();
   return;
  }
  const firstTick=shadow.phase==='fade'?shadowBiteEnds[1]:0;
  if(age*60+firstTick>=shadowBiteEnds.at(-1)) shadow.phase='done';
 }

 function tickRecall(){
  const age=recallAge();
  for(const target of recall.targets){
   if(target.released||age<recallTiming.poolClosed+target.delay||S.t<(target.retryAt||0)) continue;
   // The pool already warns the player about this fixed spawn, even at melee distance.
   const enemy=spawnMob('T5',null,{x:target.x,y:target.y,level:recall.level,minPlayerDistance:0});
   if(!enemy){
    target.retryAt=S.t+.2;
    continue;
   }
   target.released=true;
   recallEnemies.add(enemy);
  }
  const risen=recall.targets.every(target=>target.released);
  status.textContent=age<recallTiming.poolStart?'The Wraith raises his hand':
   age<recallTiming.riseStart?'The pools open':risen?'Seven enemies recalled · Defend yourself':
   'The enemies rise';
 }

 const nativeUpdate=update;
 update=function(dt){
  const previousTime=S.t;
  nativeUpdate(dt);
  if(practice && arena && S.scene==='summary'){
   status.textContent=boss.dead?'Threefold Wraith defeated':'Archer defeated';
   return;
  }
  if(!active()) return;
  if(practice){
   if(boss.dead){
    status.textContent='Threefold Wraith defeated';
    finish(true);
    return;
   }
   if(S.t>=nextActionAt && (!recall || recall.targets.every(target=>target.released))) advanceFight();
  }
  if(recall){
   tickRecall();
   return;
  }
  if(shadow){
   tickShadow(Math.max(0,S.t-previousTime));
   return;
  }
  if(walkAt!==null){
   const phase=(S.t-walkAt)*Math.PI/4;
   boss.x=homeX+74*Math.sin(phase);
   walkFacing=Math.cos(phase)<0?-1:1;
   status.textContent=practice?'Type the Wraith’s word to shoot · Arrow keys move · Shift sprints':'Floating walk · Arrow keys move';
   return;
  }
  if(S.t-castAt>=cycle) replayCast();
  const age=S.t-castAt;
  if(age>=absorb&&!drained){
   lamp.tele=0;
   lamp.out=2.8;
   drained=true;
  } else if(!drained&&age>.48){
   lamp.tele=GUT_TELE*(1-(age-.48)/(absorb-.48));
  }
  const idleStatus=practice?'Type the Wraith’s word to shoot':'Dummy boss · Arrow keys move';
  status.textContent=age<0?idleStatus:age<absorb?'Drawing light from the lantern':
   lamp.out>0?'The lantern is dark':idleStatus;
 };

 function drawShadow(cam,front){
  if(!shadow||shadow.phase==='windup'||shadow.phase==='done') return;
  const biting=shadow.phase==='bite';
  if(front!==biting) return;
  const tick=Math.floor((S.t-shadow.since)*60);
  let frame=Math.floor(tick/5)%14;
  if(shadow.phase!=='pursuit'){
   const actionTick=tick+(biting?0:shadowBiteEnds[1]);
   const pose=shadowBiteEnds.findIndex(end=>actionTick<end);
   if(pose===-1) return;
   frame=14+pose;
  }
  g.save();
  g.translate(Math.round(shadow.x-cam.x),Math.round(shadow.y-cam.y));
  g.scale(shadow.face*shadowScale,shadowScale);
  g.imageSmoothingEnabled=false;
  g.drawImage(shadowSheet,frame%8*176,Math.floor(frame/8)*80,176,80,-136,-54,176,80);
  g.restore();
 }

 const nativeDrawArcher=drawArcher;
 drawArcher=function(cam){
  if(!active()) return nativeDrawArcher(cam);
  if(recall) drawRecall(cam,false);
  drawShadow(cam,false);
  nativeDrawArcher(cam);
  drawShadow(cam,true);
  if(recall) drawRecall(cam,true);
 };

 function drawRecall(cam,front){
  const age=recallAge();
  for(const target of recall.targets){
   if(!target.released&&(target.y>P.y)===front) drawRecallTarget(cam,target,age);
  }
 }

 function drawRecallTarget(cam,target,age){
  const x=Math.round(target.x-cam.x),y=Math.round(target.y-cam.y);
  const targetAge=age-target.delay;
  const opening=easeBetween(age,recallTiming.poolStart,recallTiming.poolOpen);
  const poolSize=opening*(1-easeBetween(targetAge,recallTiming.stand,recallTiming.poolClosed));
  const rise=easeBetween(targetAge,recallTiming.riseStart,recallTiming.stand);
  g.save();
  g.imageSmoothingEnabled=false;
  if(poolSize>0){
   const w=Math.round(recallPool.width*poolSize);
   const h=Math.round(recallPool.height*poolSize*(1+.05*Math.sin(age*4)));
   g.drawImage(recallPool,x-Math.round(w/2),y-Math.round(h/2),w,h);
  }
  if(rise>0&&mobLit(target)){
   g.globalAlpha=rise;
   sprite('avRun',0,x,y+Math.round(10*(1-rise)),target.x>P.x);
  }
  g.restore();
 }

 function draw(cam){
  const age=S.t-castAt;
  const walking=walkAt!==null;
  const frame=shadow?shadow.phase==='windup'?Math.min(4,1+Math.floor((S.t-shadow.since)/.12)):0:
   walking?Math.floor((S.t-walkAt)/walkHold)%walkPoses:
   age>=0&&age<poses*hold?Math.floor(age/hold):0;
  const x=Math.round(boss.x-cam.x), y=Math.round(boss.y-cam.y);
  const flip=recall?recall.face:shadow?P.x<boss.x?-1:1:walking?walkFacing:lamp.x<boss.x?-1:1;
  const bob=walking||recall?0:Math.round(2*Math.sin(S.t*2.8));
  g.save();
  g.fillStyle='rgba(7,12,25,.46)';
  g.beginPath();g.ellipse(x,y,29,9,0,0,Math.PI*2);g.fill();
  let recallLift=0,pose=frame;
  if(recall){
   const time=recallAge();
   pose=recallFrame(time);
   recallLift=easeBetween(time,-recallTiming.windup,recallHover.raised)*
    (1-easeBetween(time,recallHover.lowering,recallHover.settled));
  }
  g.translate(x+Math.round(flip*3*recallLift),y+bob-Math.round(7*recallLift));
  g.scale(flip,1);
  g.imageSmoothingEnabled=false;
  g.drawImage(recall?recallSheet:walking?walkSheet:sheet,pose%cols*cellWidth,Math.floor(pose/cols)*cellHeight,cellWidth,cellHeight,
   -Math.round(cellWidth*scale/2),-Math.round(286*scale),Math.round(cellWidth*scale),Math.round(cellHeight*scale));
  g.restore();
  if(recall||shadow||walking||age<.64||age>=absorb) return;
  // Carry the arena's blue light toward the extended hand before the lamp goes out.
  const sourceX=lamp.x-cam.x+12, sourceY=lamp.y-cam.y-24;
  const handX=x+flip*(frame>=5&&frame<=9?62:43), handY=y+bob-104;
  g.save();
  for(let i=0;i<8;i++){
   const travel=((age-.64)*2+i/8)%1;
   const px=Math.round(sourceX+(handX-sourceX)*travel);
   const py=Math.round(sourceY+(handY-sourceY)*travel-16*Math.sin(Math.PI*travel));
   g.fillStyle=i%3?'#75caff':'#d1f8ff';
   g.fillRect(px,py,i%3?2:3,i%3?2:3);
  }
  g.restore();
 }

 window.WraithDemo={active,actor:()=>active()?boss:null,draw};
 const boot=setInterval(()=>{
  if(!ready||loaded<total||!sheet.complete||!walkSheet.complete||!shadowSheet.complete) return;
  if(!recallSheet.complete||!recallPool.complete) return;
  clearInterval(boot);
  if(sheet.naturalWidth!==1536||sheet.naturalHeight!==1280){
   status.textContent='The wraith’s sprite sheet could not load.';
   return;
  }
  reset.disabled=false;
  restart();
 },60);
})();
