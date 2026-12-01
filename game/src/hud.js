// Ashenwood — everything the player reads: health and hunger bars, the
// day/night dial, the inventory, the hints, and the title and ending
// screens. All of it is drawn on the canvas so the screenshots show it.

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 6, y + h / 2 + 0.5);
}

function drawHUD(ctx, game) {
  const p = game.player;
  const phase = dayPhase(game.dayT);
  ctx.textBaseline = 'alphabetic';

  // Top-left: health and hunger.
  bar(ctx, 20, 18, 260, 22, p.hp / SETTINGS.healthMax, '#c0392b', '♥ HEALTH', `${Math.ceil(p.hp)}`);
  bar(ctx, 20, 48, 260, 22, p.hunger / SETTINGS.hungerMax, '#d68910', '◉ HUNGER', `${Math.ceil(p.hunger)}`);

  // Top-center: the day dial — a sun that travels an arc by day, a moon
  // by night — plus the day and phase in words.
  const cx = SETTINGS.canvasWidth / 2;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(cx, 44, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, 44, 26, Math.PI, 0);
  ctx.stroke();
  const ang = Math.PI + game.dayT * Math.PI;
  const ox = cx + Math.cos(ang) * 26;
  const oy = 44 - Math.sin(ang) * 26;
  if (phase.name === 'night') {
    ctx.fillStyle = '#e8e8d8';
    ctx.beginPath();
    ctx.arc(ox, oy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.arc(ox + 3, oy - 2, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(ox, oy, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Day ${game.dayNumber} — ${phase.name.toUpperCase()}`, cx, 96);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(`Nights survived: ${p.stats.nightsSurvived} / ${SETTINGS.nightsToWin}`, cx, 116);

  // Top-right: the inventory and the score.
  const ix = SETTINGS.canvasWidth - 300;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(ix, 14, 280, 92);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', ix + 12, 34);
  ctx.font = '15px sans-serif';
  ctx.fillText(`🪵 Wood  ${p.inv.wood}`, ix + 12, 58);
  ctx.fillText(`🪨 Stone  ${p.inv.stone}`, ix + 122, 58);
  ctx.fillText(`🫐 Berries  ${p.inv.berries}`, ix + 12, 82);
  ctx.fillText(`★ Score  ${game.score}`, ix + 150, 82);

  // Bottom hints.
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(0, SETTINGS.canvasHeight - 34, SETTINGS.canvasWidth, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows move  •  click to walk  •  SPACE gather or swing axe  •  B build campfire (5 wood + 3 stone)  •  F eat berry', SETTINGS.canvasWidth / 2, SETTINGS.canvasHeight - 12);

  // A toast message above the hints.
  if (game.messageT > 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    const tw = ctx.measureText(game.message).width + 28;
    ctx.fillRect((SETTINGS.canvasWidth - tw) / 2, SETTINGS.canvasHeight - 72, tw, 30);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(game.message, SETTINGS.canvasWidth / 2, SETTINGS.canvasHeight - 52);
  }

  // Red flash when bitten.
  if (p.flashT > 0) {
    ctx.fillStyle = `rgba(200,30,30,${(p.flashT * 0.7).toFixed(3)})`;
    ctx.fillRect(0, 0, SETTINGS.canvasWidth, SETTINGS.canvasHeight);
  }
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(8,14,10,0.72)';
  ctx.fillRect(0, 0, SETTINGS.canvasWidth, SETTINGS.canvasHeight);
  ctx.fillStyle = '#f2e6c9';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('ASHENWOOD', SETTINGS.canvasWidth / 2, 300);
  ctx.font = '24px Georgia, serif';
  ctx.fillStyle = '#e8b64c';
  ctx.fillText('— Survive the Night —', SETTINGS.canvasWidth / 2, 345);
  ctx.fillStyle = '#fff';
  ctx.font = '19px sans-serif';
  const lines = [
    'Gather wood, stone and berries while the sun is up.',
    'Build a campfire before dark — its light holds the wolves off.',
    'Eat berries to keep hunger away. Survive three nights to win.',
    '',
    'WASD / arrows move   •   SPACE gather or swing   •   B build campfire   •   F eat berry',
  ];
  lines.forEach((l, i) => ctx.fillText(l, SETTINGS.canvasWidth / 2, 420 + i * 32));
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffd94d';
  const blink = 0.6 + 0.4 * Math.sin(game.elapsed * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('Press ENTER or click to begin', SETTINGS.canvasWidth / 2, 650);
  ctx.globalAlpha = 1;
}

function drawEnding(ctx, game) {
  const won = game.state === 'won';
  ctx.fillStyle = won ? 'rgba(20,26,10,0.78)' : 'rgba(20,8,8,0.78)';
  ctx.fillRect(0, 0, SETTINGS.canvasWidth, SETTINGS.canvasHeight);
  ctx.fillStyle = won ? '#ffe9a8' : '#e8b4b4';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'DAWN BREAKS — YOU SURVIVED' : 'THE FOREST CLAIMS YOU', SETTINGS.canvasWidth / 2, 300);
  ctx.fillStyle = '#fff';
  ctx.font = '22px sans-serif';
  const p = game.player;
  const lines = [
    `Nights survived: ${p.stats.nightsSurvived} of ${SETTINGS.nightsToWin}`,
    `Resources gathered: ${p.stats.gathered}`,
    `Wolves driven off: ${p.stats.wolvesRepelled}`,
    '',
    `Final score: ${game.score}`,
  ];
  lines.forEach((l, i) => ctx.fillText(l, SETTINGS.canvasWidth / 2, 400 + i * 38));
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#ffd94d';
  const blink = 0.6 + 0.4 * Math.sin(game.elapsed * 3);
  ctx.globalAlpha = blink;
  ctx.fillText('Press ENTER to play again', SETTINGS.canvasWidth / 2, 640);
  ctx.globalAlpha = 1;
}
