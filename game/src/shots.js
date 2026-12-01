// Ashenwood — the screenshot scenes. Each one rebuilds the game from a
// fixed seed and poses it so a single frame shows what the bounty asks
// for: the world and its day or night, health and hunger, the inventory,
// something gathered, something built, and the wolves.

function applyShot(game, name) {
  if (name === 'start') {
    resetGame(game, 1337);
    game.state = 'playing';
    game.dayT = 0.16; // mid-morning
    game.player.x = SETTINGS.worldWidth / 2;
    game.player.y = SETTINGS.worldHeight / 2;
    game.player.hp = 100;
    game.player.hunger = 82;
    game.player.inv = { wood: 2, stone: 1, berries: 2 };
    game.player.stats.gathered = 3;
    game.score = 15;
    // A berry bush right beside the player, freshly picked over.
    game.message = 'Morning in Ashenwood — gather before dark';
    game.messageT = 99;
    return;
  }
  if (name === 'play') {
    resetGame(game, 1337);
    game.state = 'playing';
    game.dayT = 0.74; // deep night
    game.player.x = SETTINGS.worldWidth / 2;
    game.player.y = SETTINGS.worldHeight / 2;
    game.player.hp = 76;
    game.player.hunger = 45;
    game.player.inv = { wood: 8, stone: 5, berries: 3 };
    game.player.stats.gathered = 14;
    game.player.stats.nightsSurvived = 1;
    game.score = 190;
    // A campfire already burning, and three wolves at the edge of its light.
    game.campfires.push({
      x: game.player.x + 90,
      y: game.player.y + 40,
      born: 0,
      embers: [],
    });
    const cx = game.player.x;
    const cy = game.player.y;
    game.wolves = [
      createWolf(cx + 260, cy - 120),
      createWolf(cx - 280, cy + 60),
      createWolf(cx + 120, cy + 290),
    ];
    game.wolves[0].hp = 66; // one wolf already took an axe hit
    game.message = 'Night falls — the wolves are circling';
    game.messageT = 99;
    return;
  }
  if (name === 'end') {
    resetGame(game, 1337);
    game.state = 'over';
    game.dayNumber = 3;
    game.player.stats.nightsSurvived = 2;
    game.player.stats.gathered = 23;
    game.player.stats.wolvesRepelled = 4;
    game.score = 2 * SETTINGS.scorePerNight + 23 * SETTINGS.scorePerGather + 4 * SETTINGS.scorePerWolf;
    game.player.hp = 0;
    return;
  }
  throw new Error(`unknown shot: ${name}`);
}

// Called by the test script (and by hand in a browser console):
// window.__shot('start' | 'play' | 'end') poses the scene and draws one
// frame; window.__ready becomes true once the frame is on the canvas.
function installShotHook(game) {
  window.__game = game;
  window.__ready = false;
  window.__shot = function (name) {
    applyShot(game, name);
    game.render();
    window.__ready = true;
  };
}
