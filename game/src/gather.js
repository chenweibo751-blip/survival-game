// Ashenwood — gathering: trees give wood, rocks give stone, berry
// bushes give food. Each one is depleted by gathering and grows back
// after a while, so the player keeps moving.

function allResources(game) {
  return game.world.trees.concat(game.world.rocks, game.world.bushes);
}

function nearestResource(game, maxDist) {
  const p = game.player;
  let best = null;
  let bestD = maxDist;
  for (const r of allResources(game)) {
    if (!r.alive) continue;
    const d = Math.hypot(r.x - p.x, r.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = r;
    }
  }
  return best;
}

function resourceYield(r) {
  if (r.kind === 'tree') return { key: 'wood', amount: SETTINGS.treeWood, label: 'wood' };
  if (r.kind === 'rock') return { key: 'stone', amount: SETTINGS.rockStone, label: 'stone' };
  return { key: 'berries', amount: SETTINGS.bushBerries, label: 'berries' };
}

// Space does one context action: gather the nearest resource, or swing
// the axe at the nearest wolf, or swing at the air.
function doAction(game) {
  const p = game.player;
  if (p.swingCooldown > 0) return;
  const res = nearestResource(game, 86);
  if (res) {
    startGather(game, res);
    return;
  }
  swingAxe(game);
}

function startGather(game, res) {
  game.gather = { res, t: 0 };
  AudioSys.blip(300, 0.05, 'square', 0.05);
}

function updateGather(dt, game) {
  // Dead resources grow back on their own timer.
  for (const r of allResources(game)) {
    if (!r.alive) {
      r.respawnT -= dt;
      if (r.respawnT <= 0) r.alive = true;
    }
  }
  if (!game.gather) return;
  const g = game.gather;
  const p = game.player;
  const d = Math.hypot(g.res.x - p.x, g.res.y - p.y);
  if (!g.res.alive || d > 110 || p.moving) {
    game.gather = null;
    return;
  }
  g.t += dt;
  if (g.t >= SETTINGS.gatherTimeSec) {
    const y = resourceYield(g.res);
    p.inv[y.key] += y.amount;
    p.stats.gathered += 1;
    game.score += SETTINGS.scorePerGather;
    g.res.alive = false;
    g.res.respawnT = SETTINGS.resourceRespawnSec;
    game.gather = null;
    AudioSys.blip(660, 0.08, 'sine', 0.12);
    AudioSys.blip(880, 0.08, 'sine', 0.1);
    game.message = `+${y.amount} ${y.label}`;
    game.messageT = 1.4;
  }
}

function drawResources(ctx, game) {
  for (const r of allResources(game)) {
    if (r.kind === 'tree') drawTree(ctx, r);
    else if (r.kind === 'rock') drawRock(ctx, r);
    else drawBush(ctx, r);
  }
  // The gather progress ring above the resource being worked on.
  if (game.gather) {
    const g = game.gather;
    const frac = g.t / SETTINGS.gatherTimeSec;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(g.res.x, g.res.y - 34, 14, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
}

function drawTree(ctx, t) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(t.x + 4, t.y + 12, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3d24';
  ctx.fillRect(t.x - 5, t.y - 6, 10, 20);
  if (!t.alive) {
    // A stump is all that is left after gathering.
    ctx.fillStyle = '#7a5a34';
    ctx.beginPath();
    ctx.ellipse(t.x, t.y + 12, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const lean = t.lean;
  const greens = t.tall ? ['#1f4d24', '#2a6230', '#357a3a'] : ['#2a5d2c', '#37743a', '#448a46'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.arc(t.x + lean * (i + 1) * 22, t.y - 18 - i * 18, 26 - i * 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRock(ctx, r) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(r.x + 3, r.y + r.size * 0.5, r.size * 0.9, r.size * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  if (!r.alive) return;
  ctx.fillStyle = `rgb(${r.grey},${r.grey + 8},${r.grey + 12})`;
  ctx.beginPath();
  ctx.moveTo(r.x - r.size, r.y + r.size * 0.5);
  ctx.lineTo(r.x - r.size * 0.5, r.y - r.size * 0.8);
  ctx.lineTo(r.x + r.size * 0.6, r.y - r.size * 0.6);
  ctx.lineTo(r.x + r.size, r.y + r.size * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(r.x - r.size * 0.5, r.y - r.size * 0.8);
  ctx.lineTo(r.x + r.size * 0.1, r.y - r.size * 0.9);
  ctx.lineTo(r.x + r.size * 0.6, r.y - r.size * 0.6);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 8, b.r, b.r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c5a26';
  ctx.beginPath();
  ctx.arc(b.x - 8, b.y, b.r * 0.62, 0, Math.PI * 2);
  ctx.arc(b.x + 8, b.y - 2, b.r * 0.62, 0, Math.PI * 2);
  ctx.arc(b.x, b.y - 8, b.r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  if (!b.alive) return;
  ctx.fillStyle = '#d63a4a';
  for (const [ox, oy] of [[-10, -4], [6, -10], [10, 2], [-2, -12], [0, 4]]) {
    ctx.beginPath();
    ctx.arc(b.x + ox, b.y + oy, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}
