// Ashenwood — the game itself: state, the main loop, the day/night
// clock, hunger and health, winning and losing, and a tiny WebAudio
// synth for the sound effects. No network, no build step.

// Small synth: every effect is one oscillator blip, made lazily on the
// first user gesture so browsers never complain about autoplay.
const AudioSys = {
  ctx: null,
  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch (e) {
      this.ctx = null;
    }
  },
  blip(freq, dur, type, vol) {
    this.ensure();
    if (!this.ctx) return;
    try {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.1, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start();
      o.stop(this.ctx.currentTime + dur);
    } catch (e) {
      // Sound is garnish; a failure here must never stop the game.
    }
  },
  howl() {
    this.ensure();
    if (!this.ctx) return;
    try {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(320, this.ctx.currentTime);
      o.frequency.linearRampToValueAtTime(520, this.ctx.currentTime + 0.5);
      o.frequency.linearRampToValueAtTime(280, this.ctx.currentTime + 0.9);
      g.gain.setValueAtTime(0.05, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.9);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start();
      o.stop(this.ctx.currentTime + 0.9);
    } catch (e) {
      // See blip: sound must never stop the game.
    }
  },
};

const Game = {
  state: 'title', // title | playing | over | won
  world: null,
  player: null,
  wolves: [],
  campfires: [],
  gather: null,
  elapsed: 0,
  dayT: 0.12,
  dayNumber: 1,
  spawnT: 4,
  score: 0,
  message: '',
  messageT: 0,
  lastPhase: 'day',
  canvas: null,
  ctx: null,
  camX: 0,
  camY: 0,
};

function resetGame(game, seed) {
  game.state = 'playing';
  game.world = createWorld(seed === undefined ? 20261201 : seed);
  game.player = createPlayer();
  game.wolves = [];
  game.campfires = [];
  game.gather = null;
  game.elapsed = 0;
  game.dayT = 0.12;
  game.dayNumber = 1;
  game.spawnT = 4;
  game.score = 0;
  game.message = '';
  game.messageT = 0;
  game.lastPhase = 'day';
}

function startGame() {
  resetGame(Game);
  Game.state = 'playing';
}

// A click on the canvas: on a menu screen it starts the game, in play it
// sets a walk target in world coordinates.
Game.clickAt = function (sx, sy) {
  if (Game.state !== 'playing') {
    startGame();
    return;
  }
  const wx = sx + Game.camX;
  const wy = sy + Game.camY;
  Game.player.target = {
    x: Math.max(24, Math.min(SETTINGS.worldWidth - 24, wx)),
    y: Math.max(24, Math.min(SETTINGS.worldHeight - 24, wy)),
  };
};

Game.update = function (dt) {
  const game = this;
  game.elapsed += dt;
  if (game.messageT > 0) game.messageT -= dt;
  // Keys pressed on a menu screen are forgotten every frame, so they do
  // not leak into the first frame of play.
  const pressedSnapshot = { ...Input.pressed };
  endFrameInput();
  if (game.state !== 'playing') return;

  // The clock: one day per dayLengthSec, then the day number rises.
  // Surviving a night is counted at the dawn that ends it.
  game.dayT += dt / SETTINGS.dayLengthSec;
  if (game.dayT >= 1) {
    game.dayT -= 1;
    game.dayNumber += 1;
    game.player.stats.nightsSurvived += 1;
    game.score += SETTINGS.scorePerNight;
    if (game.player.stats.nightsSurvived >= SETTINGS.nightsToWin) {
      game.state = 'won';
      AudioSys.blip(523, 0.2, 'sine', 0.12);
      AudioSys.blip(784, 0.3, 'sine', 0.12);
      return;
    }
    game.message = `Dawn of day ${game.dayNumber} — you survived the night`;
    game.messageT = 3;
  }
  const phase = dayPhase(game.dayT);
  if (phase.name === 'night' && game.lastPhase !== 'night') {
    game.message = `Night ${game.dayNumber} — the wolves are out`;
    game.messageT = 3;
    AudioSys.howl();
  }
  game.lastPhase = phase.name;

  // Hunger always falls; at zero it eats health instead.
  const p = game.player;
  p.hunger -= SETTINGS.hungerDrainPerSec * dt;
  if (p.hunger <= 0) {
    p.hunger = 0;
    p.hp -= SETTINGS.starveDrainPerSec * dt;
  }

  updatePlayer(dt, game);
  updateGather(dt, game);
  updateBuild(dt, game);
  updateWolves(dt, game);

  // Edge-triggered keys, handled once per frame.
  if (pressedSnapshot['Space']) doAction(game);
  if (pressedSnapshot['KeyB']) tryBuildCampfire(game);
  if (pressedSnapshot['KeyF']) eatBerry(game);

  if (p.hp <= 0) {
    p.hp = 0;
    game.state = 'over';
  }
};

Game.render = function () {
  const game = this;
  const ctx = game.ctx;
  if (!ctx) return;
  // Camera follows the player, clamped to the world.
  game.camX = Math.max(0, Math.min(SETTINGS.worldWidth - SETTINGS.canvasWidth, game.player.x - SETTINGS.canvasWidth / 2));
  game.camY = Math.max(0, Math.min(SETTINGS.worldHeight - SETTINGS.canvasHeight, game.player.y - SETTINGS.canvasHeight / 2));
  ctx.save();
  ctx.clearRect(0, 0, SETTINGS.canvasWidth, SETTINGS.canvasHeight);
  ctx.translate(-game.camX, -game.camY);
  drawGround(ctx, game);
  drawResources(ctx, game);
  drawCampfires(ctx, game);
  drawWolves(ctx, game);
  drawPlayer(ctx, game);
  drawLighting(ctx, game, game.camX, game.camY);
  ctx.restore();
  if (game.state === 'playing') {
    drawHUD(ctx, game);
  } else if (game.state === 'title') {
    drawTitle(ctx, game);
  } else {
    drawEnding(ctx, game);
  }
};

Game.frame = function (dt) {
  this.update(dt);
  this.render();
};

// Boot: wire the canvas, start on the title screen, and run.
(function boot() {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  Game.canvas = canvas;
  Game.ctx = canvas.getContext('2d');
  Game.world = createWorld(20261201);
  Game.player = createPlayer();
  initInput(canvas);
  installShotHook(Game);
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (consumePressed('Enter')) {
      if (Game.state !== 'playing') startGame();
    }
    Game.frame(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
