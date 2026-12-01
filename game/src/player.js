// Ashenwood — the traveller: movement, the lantern, the axe swing,
// and eating berries to hold hunger off.

function createPlayer() {
  return {
    x: SETTINGS.worldWidth / 2,
    y: SETTINGS.worldHeight / 2,
    hp: SETTINGS.healthMax,
    hunger: SETTINGS.hungerMax,
    facing: -Math.PI / 2,
    moving: false,
    walkCycle: 0,
    swingT: 0,
    swingCooldown: 0,
    target: null, // {x, y} when walking to a mouse click
    inv: { wood: 0, stone: 0, berries: 0 },
    stats: { gathered: 0, wolvesRepelled: 0, nightsSurvived: 0 },
    flashT: 0, // red flash timer after a bite
  };
}

// Keep the player out of tree trunks and rocks: a cheap circle push-out.
function collideSolids(p, game) {
  const solids = [];
  for (const t of game.world.trees) if (t.alive) solids.push({ x: t.x, y: t.y, r: t.trunkR });
  for (const r of game.world.rocks) if (r.alive) solids.push({ x: r.x, y: r.y, r: r.size * 0.8 });
  for (const s of solids) {
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const d = Math.hypot(dx, dy);
    const min = s.r + SETTINGS.playerRadius - 4;
    if (d > 0.01 && d < min) {
      p.x = s.x + (dx / d) * min;
      p.y = s.y + (dy / d) * min;
    }
  }
}

function updatePlayer(dt, game) {
  const p = game.player;
  if (p.flashT > 0) p.flashT -= dt;
  if (p.swingCooldown > 0) p.swingCooldown -= dt;
  if (p.swingT > 0) p.swingT -= dt;

  let vx = 0;
  let vy = 0;
  const k = Input.keys;
  if (k['KeyW'] || k['ArrowUp']) vy -= 1;
  if (k['KeyS'] || k['ArrowDown']) vy += 1;
  if (k['KeyA'] || k['ArrowLeft']) vx -= 1;
  if (k['KeyD'] || k['ArrowRight']) vx += 1;

  if (vx !== 0 || vy !== 0) {
    // Keyboard input cancels a mouse walk target.
    p.target = null;
    const len = Math.hypot(vx, vy);
    vx /= len;
    vy /= len;
    p.facing = Math.atan2(vy, vx);
  } else if (p.target) {
    const dx = p.target.x - p.x;
    const dy = p.target.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) {
      p.target = null;
    } else {
      vx = dx / d;
      vy = dy / d;
      p.facing = Math.atan2(vy, vx);
    }
  }

  p.moving = vx !== 0 || vy !== 0;
  if (p.moving) {
    p.walkCycle += dt * 11;
    p.x += vx * SETTINGS.playerSpeed * dt;
    p.y += vy * SETTINGS.playerSpeed * dt;
  }
  p.x = Math.max(24, Math.min(SETTINGS.worldWidth - 24, p.x));
  p.y = Math.max(24, Math.min(SETTINGS.worldHeight - 24, p.y));
  collideSolids(p, game);
}

function eatBerry(game) {
  const p = game.player;
  if (p.inv.berries <= 0) {
    game.message = 'No berries — pick a berry bush first';
    game.messageT = 2;
    return;
  }
  if (p.hunger >= SETTINGS.hungerMax) {
    game.message = 'Already full';
    game.messageT = 1.5;
    return;
  }
  p.inv.berries -= 1;
  p.hunger = Math.min(SETTINGS.hungerMax, p.hunger + SETTINGS.berryFood);
  AudioSys.blip(520, 0.09, 'sine', 0.12);
  game.message = `Ate a berry (+${SETTINGS.berryFood} hunger)`;
  game.messageT = 1.5;
}

function drawPlayer(ctx, game) {
  const p = game.player;
  const bob = p.moving ? Math.sin(p.walkCycle) * 3 : 0;
  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 16, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak: a hooded traveller, drawn facing the movement direction.
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.4);
  ctx.rotate(p.facing + Math.PI / 2);
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.quadraticCurveTo(15, -6, 13, 14);
  ctx.quadraticCurveTo(0, 19, -13, 14);
  ctx.quadraticCurveTo(-15, -6, 0, -20);
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#5d3620';
  ctx.beginPath();
  ctx.arc(0, -8, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(0, -6, 5, 0, Math.PI * 2);
  ctx.fill();
  // The axe, raised while swinging.
  ctx.strokeStyle = '#8a8f96';
  ctx.lineWidth = 3;
  const swing = p.swingT > 0 ? (0.45 - p.swingT) / 0.45 : 0;
  const armA = -0.9 + swing * 1.8;
  ctx.beginPath();
  ctx.moveTo(10, 2);
  ctx.lineTo(10 + Math.cos(armA) * 22, 2 + Math.sin(armA) * 22);
  ctx.stroke();
  ctx.restore();
  // The lantern swings at the belt and throws a warm glow at night.
  const lx = p.x + Math.cos(p.facing + 2.4) * 20;
  const ly = p.y + Math.sin(p.facing + 2.4) * 20;
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(lx - 4, ly - 6, 8, 12);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(lx, ly, 4, 0, Math.PI * 2);
  ctx.fill();
  if (dayPhase(game.dayT).name === 'night') {
    const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, 60);
    g.addColorStop(0, 'rgba(255,214,138,0.35)');
    g.addColorStop(1, 'rgba(255,214,138,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, 60, 0, Math.PI * 2);
    ctx.fill();
  }
}
