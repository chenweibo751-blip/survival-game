// Ashenwood — the threat: wolves come out of the treeline at night,
// circle the traveller, and bite. Firelight holds them off, and three
// good axe swings send one running.

function createWolf(x, y) {
  return {
    x, y,
    hp: SETTINGS.wolfHealth,
    state: 'stalk', // stalk | flee
    biteT: 0,
    fleeT: 0,
    angle: 0,
    stepCycle: Math.random() * 6,
  };
}

function spawnWolf(game) {
  const p = game.player;
  const a = Math.random() * Math.PI * 2;
  const d = 520 + Math.random() * 220;
  const x = Math.max(40, Math.min(SETTINGS.worldWidth - 40, p.x + Math.cos(a) * d));
  const y = Math.max(40, Math.min(SETTINGS.worldHeight - 40, p.y + Math.sin(a) * d));
  game.wolves.push(createWolf(x, y));
  AudioSys.howl();
}

function wolfCountTonight(game) {
  return 1 + game.dayNumber; // night one brings two, then more
}

function updateWolves(dt, game) {
  const p = game.player;
  const phase = dayPhase(game.dayT);
  // Spawn while it is night, up to tonight's pack size.
  if (phase.name === 'night') {
    game.spawnT -= dt;
    if (game.spawnT <= 0 && game.wolves.length < wolfCountTonight(game)) {
      game.spawnT = 6;
      spawnWolf(game);
    }
  }
  for (const w of game.wolves) {
    if (w.biteT > 0) w.biteT -= dt;
    w.stepCycle += dt * 9;
    const dx = p.x - w.x;
    const dy = p.y - w.y;
    const d = Math.hypot(dx, dy);
    if (w.state === 'flee') {
      w.fleeT -= dt;
      w.x -= (dx / (d || 1)) * SETTINGS.wolfSpeed * 1.4 * dt;
      w.y -= (dy / (d || 1)) * SETTINGS.wolfSpeed * 1.4 * dt;
      continue;
    }
    // Firelight is a wall: stop at the edge of the nearest campfire's light.
    let blocked = false;
    for (const f of game.campfires) {
      const fd = Math.hypot(f.x - w.x, f.y - w.y);
      if (fd < SETTINGS.wolfFearRadius) {
        blocked = true;
        // Slide sideways around the fire instead of piling up on it.
        const fx = f.x - w.x;
        const fy = f.y - w.y;
        const fl = Math.hypot(fx, fy) || 1;
        w.x += (-fy / fl) * SETTINGS.wolfSpeed * 0.5 * dt;
        w.y += (fx / fl) * SETTINGS.wolfSpeed * 0.5 * dt;
        w.angle = Math.atan2(-fy, -fx);
      }
    }
    if (!blocked && d > 30) {
      w.x += (dx / d) * SETTINGS.wolfSpeed * dt;
      w.y += (dy / d) * SETTINGS.wolfSpeed * dt;
      w.angle = Math.atan2(dy, dx);
    }
    // Close enough to bite.
    if (d < 34 && w.biteT <= 0) {
      w.biteT = SETTINGS.wolfBiteCooldownSec;
      p.hp -= SETTINGS.wolfBite;
      p.flashT = 0.35;
      p.x += (dx / (d || 1)) * -14;
      p.y += (dy / (d || 1)) * -14;
      AudioSys.blip(140, 0.12, 'sawtooth', 0.14);
      game.message = 'A wolf bit you!';
      game.messageT = 1.2;
    }
  }
  // Fled wolves that ran far enough, and dead ones, leave the map.
  game.wolves = game.wolves.filter((w) => {
    if (w.state === 'flee' && w.fleeT <= 0) return false;
    return true;
  });
}

// The axe swing: hits every wolf inside range and in front of the player.
function swingAxe(game) {
  const p = game.player;
  p.swingT = 0.45;
  p.swingCooldown = SETTINGS.axeCooldownSec;
  AudioSys.blip(220, 0.06, 'square', 0.08);
  let hitAny = false;
  for (const w of game.wolves) {
    if (w.state === 'flee') continue;
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d > SETTINGS.axeRange) continue;
    const ang = Math.atan2(w.y - p.y, w.x - p.x);
    let diff = Math.abs(ang - p.facing);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > 1.2) continue;
    hitAny = true;
    w.hp -= SETTINGS.axeDamage;
    // Knock the wolf back a step.
    w.x += Math.cos(ang) * 26;
    w.y += Math.sin(ang) * 26;
    if (w.hp <= 0) {
      w.state = 'flee';
      w.fleeT = 2.2;
      p.stats.wolvesRepelled += 1;
      game.score += SETTINGS.scorePerWolf;
      game.message = 'Wolf driven off!';
      game.messageT = 1.6;
    }
  }
  if (hitAny) AudioSys.blip(420, 0.07, 'square', 0.1);
}

function drawWolves(ctx, game) {
  for (const w of game.wolves) {
    const bob = Math.sin(w.stepCycle) * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(w.x, w.y + 12, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(w.x, w.y + bob * 0.4);
    ctx.rotate(w.angle);
    // Body, head, ears and tail: one grey shadow of a wolf.
    ctx.fillStyle = '#5a5f6b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(18, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -7);
    ctx.lineTo(18, -14);
    ctx.lineTo(21, -6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.quadraticCurveTo(-30, -6, -32, 4);
    ctx.quadraticCurveTo(-24, 6, -18, 3);
    ctx.fill();
    // Eyes glow after dark so the threat reads in the screenshots.
    if (dayPhase(game.dayT).name === 'night' || dayPhase(game.dayT).name === 'dusk') {
      ctx.fillStyle = '#ffd23c';
      ctx.beginPath();
      ctx.arc(20, -3.5, 1.8, 0, Math.PI * 2);
      ctx.arc(20, 3.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // A hurt wolf shows its remaining health.
    if (w.hp < SETTINGS.wolfHealth && w.state !== 'flee') {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(w.x - 16, w.y - 26, 32, 5);
      ctx.fillStyle = '#d63a4a';
      ctx.fillRect(w.x - 16, w.y - 26, 32 * (w.hp / SETTINGS.wolfHealth), 5);
    }
  }
}
