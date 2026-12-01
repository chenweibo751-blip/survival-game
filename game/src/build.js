// Ashenwood — building: a campfire costs wood and stone, throws a wide
// ring of light that wolves will not cross, and slowly heals a traveller
// who stands close to it at night.

function tryBuildCampfire(game) {
  const p = game.player;
  const cost = SETTINGS.campfireCost;
  if (game.campfires.length >= SETTINGS.maxCampfires) {
    game.message = `No more campfires (max ${SETTINGS.maxCampfires})`;
    game.messageT = 2;
    return;
  }
  if (p.inv.wood < cost.wood || p.inv.stone < cost.stone) {
    game.message = `Campfire needs ${cost.wood} wood and ${cost.stone} stone`;
    game.messageT = 2;
    return;
  }
  p.inv.wood -= cost.wood;
  p.inv.stone -= cost.stone;
  const fx = p.x + Math.cos(p.facing) * 52;
  const fy = p.y + Math.sin(p.facing) * 52;
  game.campfires.push({
    x: Math.max(40, Math.min(SETTINGS.worldWidth - 40, fx)),
    y: Math.max(40, Math.min(SETTINGS.worldHeight - 40, fy)),
    born: game.elapsed,
    embers: [],
  });
  AudioSys.blip(180, 0.15, 'sawtooth', 0.1);
  game.message = 'Campfire built — wolves keep their distance';
  game.messageT = 2.5;
}

function nearestCampfire(game) {
  const p = game.player;
  let best = null;
  let bestD = Infinity;
  for (const f of game.campfires) {
    const d = Math.hypot(f.x - p.x, f.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = f;
    }
  }
  return best ? { fire: best, dist: bestD } : null;
}

function updateBuild(dt, game) {
  const p = game.player;
  const phase = dayPhase(game.dayT);
  for (const f of game.campfires) {
    // Embers rise and fade above the flame.
    if (Math.random() < dt * 6) {
      f.embers.push({ x: f.x + (Math.random() - 0.5) * 18, y: f.y - 8, vy: 26 + Math.random() * 22, life: 0.9 });
    }
    for (const e of f.embers) {
      e.y -= e.vy * dt;
      e.life -= dt;
    }
    f.embers = f.embers.filter((e) => e.life > 0);
  }
  // Standing by the fire at night slowly mends the traveller.
  if (phase.name === 'night' || phase.name === 'dusk') {
    const near = nearestCampfire(game);
    if (near && near.dist < SETTINGS.campfireLightRadius * 0.8) {
      p.hp = Math.min(SETTINGS.healthMax, p.hp + SETTINGS.campfireHealPerSec * dt);
    }
  }
}

function drawCampfires(ctx, game) {
  for (const f of game.campfires) {
    const flick = Math.sin(game.elapsed * 9 + f.born) * 3 + Math.sin(game.elapsed * 23 + f.born * 2) * 1.5;
    // Warm ground glow.
    const g = ctx.createRadialGradient(f.x, f.y, 6, f.x, f.y, 90);
    g.addColorStop(0, 'rgba(255,170,60,0.4)');
    g.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 90, 0, Math.PI * 2);
    ctx.fill();
    // Stone ring.
    ctx.fillStyle = '#8d8d8d';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 14, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Crossed logs.
    ctx.strokeStyle = '#4a2f18';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(f.x - 13, f.y + 6);
    ctx.lineTo(f.x + 13, f.y - 6);
    ctx.moveTo(f.x + 13, f.y + 6);
    ctx.lineTo(f.x - 13, f.y - 6);
    ctx.stroke();
    // The flame: two layered tongues that flicker with time.
    ctx.fillStyle = '#e8701e';
    ctx.beginPath();
    ctx.moveTo(f.x - 11, f.y);
    ctx.quadraticCurveTo(f.x - 7, f.y - 24 - flick, f.x, f.y - 30 - flick);
    ctx.quadraticCurveTo(f.x + 7, f.y - 24 + flick, f.x + 11, f.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffc93c';
    ctx.beginPath();
    ctx.moveTo(f.x - 6, f.y);
    ctx.quadraticCurveTo(f.x - 3, f.y - 14 - flick, f.x, f.y - 18 - flick);
    ctx.quadraticCurveTo(f.x + 3, f.y - 14 + flick, f.x + 6, f.y);
    ctx.closePath();
    ctx.fill();
    // Rising embers.
    for (const e of f.embers) {
      ctx.fillStyle = `rgba(255,180,80,${Math.max(0, e.life).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
