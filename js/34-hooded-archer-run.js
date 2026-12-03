// Isolated Chapter V movement preview using the game's player and camera.
(() => {
 if (location.hash !== '#lamplit-vaults' || new URLSearchParams(location.search).get('archer') !== 'run') return;
 const idle = new Image(), run = new Image();
 idle.src = 'assets/previews/hooded-archer/idle.png';
 run.src = 'assets/previews/hooded-archer/run.png';
 const nativeDraw = drawArcher;
 let runningSince = null;
 drawArcher = function(cam) {
  if (S.scene !== 'over' || S.chapter !== 4 || !idle.naturalWidth || !run.naturalWidth) {
   runningSince = null;
   return nativeDraw(cam);
  }
  const moving = P.anim === 'run';
  if (moving) runningSince ??= P.at;
  else runningSince = null;
  const frame = moving ? Math.floor(Math.max(0, P.at - runningSince) * 10) % 6 : 0;
  g.save();
  g.translate(Math.round(P.x - cam.x), Math.round(P.y - cam.y));
  g.scale(P.face < 0 ? -1 : 1, 1);
  g.fillStyle = 'rgba(12,16,24,.62)';
  g.beginPath();
  g.ellipse(0,-1,27,9,0,0,Math.PI*2);
  g.fill();
  g.imageSmoothingEnabled = false;
  if (moving) g.drawImage(run,frame*192,0,192,192,-98,-154,192,192);
  else g.drawImage(idle,-56,-107,116,107);
  g.restore();
 };
})();
