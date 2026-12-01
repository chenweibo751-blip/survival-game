// Ashenwood — the forest itself: a seeded layout, the day/night cycle,
// the ground and pond, and the night lighting that hides everything
// outside the lantern and the campfires.

// A small seeded generator so a fixed seed always grows the same forest
// (the screenshot scenes rely on it).
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    trees: [],
    rocks: [],
    bushes: [],
    patches: [],
    flowers: [],
    fireflies: [],
    // A still pond in the north-west, good for orienting the player.
    pond: { x: 430, y: 330, rx: 210, ry: 130 },
  };

  // Grass patches for texture: darker and lighter blobs across the map.
  for (let i = 0; i < 90; i++) {
    world.patches.push({
      x: 40 + rng() * (SETTINGS.worldWidth - 80),
      y: 40 + rng() * (SETTINGS.worldHeight - 80),
      r: 30 + rng() * 90,
      shade: rng(),
    });
  }
  for (let i = 0; i < 40; i++) {
    world.flowers.push({
      x: 40 + rng() * (SETTINGS.worldWidth - 80),
      y: 40 + rng() * (SETTINGS.worldHeight - 80),
      color: ['#e8e36a', '#e58fb1', '#f2f2f2'][Math.floor(rng() * 3)],
    });
  }
  for (let i = 0; i < 26; i++) {
    world.fireflies.push({
      x: rng() * SETTINGS.worldWidth,
      y: rng() * SETTINGS.worldHeight,
      phase: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 0.8,
    });
  }

  // Scatter resources with rejection sampling: keep them out of the pond
  // and away from the spawn clearing in the middle of the map.
  function scatter(count, minR, make) {
    const placed = [];
    let guard = 0;
    while (placed.length < count && guard++ < 4000) {
      const x = 60 + rng() * (SETTINGS.worldWidth - 120);
      const y = 60 + rng() * (SETTINGS.worldHeight - 120);
      const dx = (x - world.pond.x) / (world.pond.rx + 40);
      const dy = (y - world.pond.y) / (world.pond.ry + 40);
      if (dx * dx + dy * dy < 1) continue;
      const dc = Math.hypot(x - SETTINGS.worldWidth / 2, y - SETTINGS.worldHeight / 2);
      if (dc < 130) continue;
      if (placed.some((p) => Math.hypot(p.x - x, p.y - y) < minR)) continue;
      const item = make(x, y, rng);
      placed.push(item);
    }
    return placed;
  }

  world.trees = scatter(SETTINGS.counts.trees, 110, (x, y, r) => ({
    kind: 'tree', x, y, alive: true, respawnT: 0,
    trunkR: 13 + r() * 4, tall: r() > 0.5, lean: (r() - 0.5) * 0.24,
  }));
  world.rocks = scatter(SETTINGS.counts.rocks, 120, (x, y, r) => ({
    kind: 'rock', x, y, alive: true, respawnT: 0,
    size: 16 + r() * 12, grey: 120 + Math.floor(r() * 50),
  }));
  world.bushes = scatter(SETTINGS.counts.bushes, 100, (x, y, r) => ({
    kind: 'bush', x, y, alive: true, respawnT: 0,
    r: 20 + r() * 8,
  }));
  return world;
}

// Where the day is: 0..1 across one full cycle. Day runs 0 to 0.55,
// dusk to 0.65, night to 0.95, and dawn closes the day.
function dayPhase(dayT) {
  if (dayT < 0.55) return { name: 'day', darkness: 0 };
  if (dayT < 0.65) {
    const k = (dayT - 0.55) / 0.1;
    return { name: 'dusk', darkness: 0.45 * k };
  }
  if (dayT < 0.95) return { name: 'night', darkness: 0.72 };
  const k = (dayT - 0.95) / 0.05;
  return { name: 'dawn', darkness: 0.72 * (1 - k) };
}

function drawGround(ctx, game) {
  const w = game.world;
  ctx.fillStyle = '#3d6b35';
  ctx.fillRect(0, 0, SETTINGS.worldWidth, SETTINGS.worldHeight);
  for (const p of w.patches) {
    ctx.fillStyle = p.shade > 0.5 ? 'rgba(46,94,40,0.55)' : 'rgba(88,138,62,0.4)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // The spawn clearing: worn dirt where the traveller wakes up.
  ctx.fillStyle = 'rgba(122,96,58,0.5)';
  ctx.beginPath();
  ctx.ellipse(SETTINGS.worldWidth / 2, SETTINGS.worldHeight / 2, 150, 105, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pond with a pale rim and two ripple rings.
  ctx.fillStyle = '#7fb3c8';
  ctx.beginPath();
  ctx.ellipse(w.pond.x, w.pond.y, w.pond.rx, w.pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5d94ad';
  ctx.beginPath();
  ctx.ellipse(w.pond.x, w.pond.y, w.pond.rx - 16, w.pond.ry - 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,248,250,0.5)';
  ctx.lineWidth = 2;
  for (const rr of [0.45, 0.7]) {
    ctx.beginPath();
    ctx.ellipse(w.pond.x, w.pond.y, w.pond.rx * rr, w.pond.ry * rr, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const f of w.flowers) {
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Night darkness with holes cut out for the lantern and each campfire.
// The darkness lives on its own offscreen layer: punching holes in it
// must never erase the world drawn underneath, so the holes are cut
// from the layer and the layer is then laid over the scene.
let lightLayer = null;

function drawLighting(ctx, game, camX, camY) {
  const phase = dayPhase(game.dayT);
  if (phase.darkness <= 0.01) return;
  const cw = SETTINGS.canvasWidth;
  const ch = SETTINGS.canvasHeight;
  if (typeof document === 'undefined' || !document.createElement) return;
  if (!lightLayer) {
    lightLayer = document.createElement('canvas');
    lightLayer.width = cw;
    lightLayer.height = ch;
  }
  const lctx = lightLayer.getContext('2d');
  lctx.clearRect(0, 0, cw, ch);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = `rgba(6,10,26,${phase.darkness})`;
  lctx.fillRect(0, 0, cw, ch);
  lctx.globalCompositeOperation = 'destination-out';
  const holes = [
    { x: game.player.x - camX, y: game.player.y - camY, r: SETTINGS.lanternRadius },
  ];
  for (const f of game.campfires) {
    holes.push({ x: f.x - camX, y: f.y - camY, r: SETTINGS.campfireLightRadius });
  }
  for (const h of holes) {
    const g = lctx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
    g.addColorStop(0, 'rgba(0,0,0,0.96)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.75)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath();
    lctx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
    lctx.fill();
  }
  // Lay the layer over the scene in screen space, whatever transform the
  // caller is using.
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(lightLayer, 0, 0);
  ctx.restore();
  // Fireflies only show after dark.
  if (phase.name === 'night') {
    for (const f of game.world.fireflies) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(game.elapsed * f.speed + f.phase));
      ctx.fillStyle = `rgba(190,255,140,${(tw * 0.8).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
