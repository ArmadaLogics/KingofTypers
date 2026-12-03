/* Save-isolated Chapter II training encounter. The cast telegraph is cosmetic. */
(() => {
 if (location.hash !== '#ice-mage-dummy') return;
 const root = 'assets/bosses/ice-mage/';
 const walking = new URLSearchParams(location.search).get('preview') === 'walk';
 const fight = new URLSearchParams(location.search).get('preview') === 'fight';
 const sheets = (walking ? ['walk'] : fight ? ['circle', 'cast', 'walk'] : ['circle', 'cast']).map(name => {
  const image = new Image();
  image.src = root + name + '.png';
  return image;
 });
 let dummy, castAt, homeX;
 let targetCycle = -1, impactCycle = -1, targetX, targetY, targetLevel;
 const radius = 48;
 const walkTime = 11 * .11 * 2;
 const cycleTime = walking ? walkTime : (fight ? walkTime : 0) + 29 * .07 + .6;
 function phase(){
  const elapsed = Math.max(0, S.t - castAt);
  const cycle = Math.floor(elapsed / cycleTime);
  const local = elapsed % cycleTime;
  const stepping = walking || (fight && local < walkTime);
  return {cycle, stepping, time:fight && !stepping ? local-walkTime : local,
   direction:(walking || fight) && cycle % 2 ? -1 : 1};
 }
 const demo = window.IceMageDummy = {
  fight,
  // Keep both combatants in view, with room above the lifted staff and word plate.
  view(arena) {
   if (!dummy || S.scene !== 'stage' || W !== arena || !mobs.includes(dummy)) return null;
   const left=Math.min(P.x-80,dummy.x-150), right=Math.max(P.x+80,dummy.x+150);
   const top=Math.min(P.y-115,dummy.y-290), bottom=Math.max(P.y+50,dummy.y+50);
   const z=Math.min(1, (VW-48)/(right-left), (VH-145)/(bottom-top));
   return {z, ox:Math.round((VW-(right+left)*z)/2), oy:Math.round((VH+35-(top+bottom)*z)/2)};
  },
  tick(m) {
   if (m !== dummy) return false;
   const {time,direction,stepping,cycle} = phase();
   if (walking || fight) m.x = homeX + direction*((stepping ? time/walkTime : 1)*44-22);
   m.armour = false;
   if (fight) {
    if (stepping) return true;
    if (cycle !== targetCycle) {
     targetCycle = cycle;
     targetX=P.x; targetY=P.y; targetLevel=P.level;
    }
    if (time >= 19*.07 && impactCycle !== cycle) {
     impactCycle = cycle;
     if (P.level === targetLevel && Math.hypot(P.x-targetX,P.y-targetY) <= radius && S.iframe<=0) {
      loseWard('Ice Mage scepter',15,m);
      S.iframe=nodeIframe();
     }
    }
   } else m.hp = m.maxHp;
   m.windCd = 1;
   return true;
  },
  body(m, x, y) {
   if (m !== dummy) return false;
   const {time,direction,stepping} = phase();
   const frame = Math.min(28, Math.floor(time / .07));
   g.save();
   g.translate(Math.round(x), Math.round(y));
   if (fight && !stepping && targetCycle >= 0 && time <= 20*.07) {
    g.beginPath(); g.arc(targetX-m.x,targetY-m.y,radius,0,Math.PI*2);
    g.fillStyle='rgba(105,210,255,.22)'; g.fill();
    g.strokeStyle='#93e8ff'; g.lineWidth=2; g.stroke();
   }
   g.scale(direction*1.4, 1.4);
   g.imageSmoothingEnabled = false;
   if (stepping) {
    const step = Math.floor(time/.11)%11;
    g.drawImage(sheets[fight ? 2 : 0], step*192, 0, 192, 256, -96, -201, 192, 256);
   } else {
   g.drawImage(sheets[0], frame*192, 0, 192, 256, -96, -201, 192, 256);
   g.drawImage(sheets[1], frame*192, 0, 192, 256, -96, -201, 192, 256);
   }
   g.restore();
   return true;
  }
 };
 const timer = setInterval(() => {
  if (!ready || loaded < total || sheets.some(s => !s.complete)) return;
  clearInterval(timer);
  if (sheets.some((sheet,i) => sheet.naturalWidth !== (walking || i===2 ? 2112 : 5568) || sheet.naturalHeight !== 256)) throw Error('Ice mage sheets failed to load');
  __K.reset();
  enterChapter(1);
  enterStage(9);
  S.card=null; S.cardQ=[]; S.cardHold=null; S.hint=null; S.skCard=null; S.tq=[];
  S.wave=DEF().stages[9].waves.length-1; S.spawnQ=[]; S.waveFlashT=0;
  S.supT=Infinity; S.arrT=Infinity; S.hitstop=0; S.opt=false;
  mobs=mobs.filter(m=>m.door); arrows=[]; fx=[]; keys.clear();
  for(const u of Object.values(HINT_UNIT)) S.taught['hint:'+u.kind]=1;
  S.taught.hp=1;
  dummy=spawnMob(fight ? 'LZ' : 'TU');
  const flow=buildFlow(W,P.x,P.y,P.level);
  let best=Infinity;
  for(let row=1;row<W.h-1;row++) for(let col=1;col<W.w-1;col++){
   const x=(col+.5)*T, y=(row+.5)*T, cell=cellAt(W,x,y);
   if(!cell.walk || cell.level!==P.level || flow[row*W.w+col]<0 || !twRoom(x,y)) continue;
   const score=Math.hypot(x-P.x,y-(P.y-150));
   if(score<best){best=score;Object.assign(dummy,{x,y,level:P.level});}
  }
  dummy.maxHp=dummy.hp=fight ? 4 : Math.max(12,dummy.hp||0);
  dummy.previewPlateLift=242; dummy.afx=null; dummy.armour=false;
  homeX=dummy.x; castAt=S.t;
  S.msg=fight ? 'ICE MAGE Â· Type its word to shoot Â· Arrow keys dodge the frost circle' : 'ICE MAGE DUMMY Â· Type its name to practice Â· Arrow keys move'; S.msgT=6;
  demo.ready=true;
 },60);
})();
