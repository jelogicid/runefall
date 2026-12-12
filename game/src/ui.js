// Canvas UI Renderer & Hitbox Registry for all RUNEFALL screens.
import { ELEMENTS, FONT, PALETTE } from './palette.js';
import { formatCardDesc } from './cards.js';
import { computeCardBlock, computeCardDamage, computeEnemyIntentDamage } from './combat.js';
import { NODE_TYPES, getReachableNodeIds } from './map.js';
import { drawCardArt, drawEnemySprite, drawRunesmith, drawSkyBackdrop, roundRect, wrapText } from './art.js';

export function createUiState() {
  return {
    hits: [],
    hoverId: null,
    mouseX: 0,
    mouseY: 0,
  };
}

function addHit(ui, id, x, y, w, h, onClick, meta = null) {
  ui.hits.push({ id, x, y, w, h, onClick, meta });
}

export function renderGame(ctx, w, h, state, ui, time, actions) {
  ui.hits = [];
  drawSkyBackdrop(ctx, w, h, time, state.shards);

  if (state.screen === 'TITLE') {
    drawTitleScreen(ctx, w, h, state, ui, time, actions);
    return;
  }

  drawTopBar(ctx, w, state, ui, actions);

  if (state.screen === 'MAP') {
    drawMapScreen(ctx, w, h, state, ui, time, actions);
  } else if (state.screen === 'COMBAT') {
    drawCombatScreen(ctx, w, h, state, ui, time, actions);
  } else if (state.screen === 'REWARD') {
    drawRewardScreen(ctx, w, h, state, ui, actions);
  } else if (state.screen === 'SHOP') {
    drawShopScreen(ctx, w, h, state, ui, actions);
  } else if (state.screen === 'REST') {
    drawRestScreen(ctx, w, h, state, ui, actions);
  } else if (state.screen === 'EVENT') {
    drawEventScreen(ctx, w, h, state, ui, actions);
  } else if (state.screen === 'END') {
    drawEndScreen(ctx, w, h, state, ui, actions);
  }

  if (state.modal) {
    drawModal(ctx, w, h, state, ui, actions);
  }
}

function drawButton(ctx, ui, id, x, y, w, h, label, opts = {}) {
  const hovered = ui.hoverId === id;
  const disabled = Boolean(opts.disabled);
  const bg = disabled ? '#151a28' : hovered ? opts.hoverBg ?? '#2b3859' : opts.bg ?? PALETTE.bgPanelAlt;
  const border = disabled ? '#28324d' : hovered ? opts.accent ?? PALETTE.cyan : opts.border ?? PALETTE.borderBright;

  ctx.save();
  ctx.fillStyle = bg;
  ctx.strokeStyle = border;
  ctx.lineWidth = hovered && !disabled ? 2.2 : 1.5;
  roundRect(ctx, x, y, w, h, opts.radius ?? 8);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = disabled ? PALETTE.textMuted : opts.textColor ?? PALETTE.text;
  ctx.font = opts.font ?? FONT.body;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2);
  ctx.restore();

  if (!disabled && opts.onClick) {
    addHit(ui, id, x, y, w, h, opts.onClick);
  }
}

function drawTitleScreen(ctx, w, h, state, ui, time, actions) {
  ctx.save();
  ctx.textAlign = 'center';

  // Glowing emblem
  const cx = w / 2;
  const cy = h * 0.25;
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 48 + Math.sin(time * 2) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.magenta;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 36);
  ctx.lineTo(cx + 28, cy);
  ctx.lineTo(cx, cy + 36);
  ctx.lineTo(cx - 28, cy);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 54px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('RUNEFALL', cx, h * 0.41);

  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('ROGUELIKE DECKBUILDER  •  FORGE THE CRACKED SKY', cx, h * 0.47);

  // Mechanics summary card
  const boxW = Math.min(640, w - 80);
  const boxX = cx - boxW / 2;
  const boxY = h * 0.53;
  ctx.fillStyle = 'rgba(26, 34, 54, 0.88)';
  ctx.strokeStyle = PALETTE.borderBright;
  ctx.lineWidth = 1.5;
  roundRect(ctx, boxX, boxY, boxW, 118, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.gold;
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SIGNATURE MECHANIC: RUNE CHARGE', cx, boxY + 24);
  ctx.fillStyle = PALETTE.textDim;
  ctx.font = FONT.body;
  ctx.fillText('Play 2 cards of the same Rune (Ember / Frost / Storm / Void) in a row', cx, boxY + 52);
  ctx.fillText('to ignite CHARGE — doubling or empowering your next card of that Rune!', cx, boxY + 74);
  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = FONT.small;
  ctx.fillText('Controls: Mouse Click or Keys [1-5] Play Card • [Space] End Turn • [D] Deck • [M] Mute', cx, boxY + 100);

  drawButton(ctx, ui, 'btn_start', cx - 130, h * 0.74, 260, 52, 'BEGIN RUN', {
    bg: '#1c3b57',
    hoverBg: '#25527a',
    accent: PALETTE.cyan,
    font: '700 20px "Segoe UI", system-ui, sans-serif',
    onClick: () => actions.startNewRun(),
  });

  ctx.fillStyle = PALETTE.textMuted;
  ctx.font = FONT.small;
  ctx.fillText(`Run Seed: ${state.seed}`, cx, h * 0.85);
  ctx.restore();
}

function drawTopBar(ctx, w, state, ui, actions) {
  ctx.save();
  ctx.fillStyle = 'rgba(13, 18, 30, 0.94)';
  ctx.fillRect(0, 0, w, 52);
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 52);
  ctx.lineTo(w, 52);
  ctx.stroke();

  // Brand + HP + Gold + Floor
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('RUNEFALL', 18, 26);

  ctx.fillStyle = PALETTE.hpBright;
  ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`♥ ${state.run.hp}/${state.run.maxHp}`, 128, 26);

  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`◈ ${state.run.gold}g`, 228, 26);

  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`Floor ${state.run.floor}/13`, 312, 26);

  // Relics strip
  let rx = 415;
  for (let i = 0; i < state.run.relics.length; i++) {
    const r = state.run.relics[i];
    const hid = `relic_${r.id}_${i}`;
    const hovered = ui.hoverId === hid;
    ctx.fillStyle = hovered ? '#2c3858' : '#1b243b';
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 1.5;
    roundRect(ctx, rx, 11, 30, 30, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = r.color;
    ctx.font = '700 16px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(r.symbol, rx + 15, 27);
    addHit(ui, hid, rx, 11, 30, 30, null, r);

    if (hovered) {
      ctx.fillStyle = 'rgba(11, 14, 23, 0.96)';
      ctx.strokeStyle = r.color;
      roundRect(ctx, rx, 48, 250, 54, 6);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'left';
      ctx.fillStyle = r.color;
      ctx.font = FONT.small;
      ctx.fillText(r.name, rx + 10, 64);
      ctx.fillStyle = PALETTE.textDim;
      ctx.fillText(r.desc, rx + 10, 84);
    }
    rx += 36;
  }

  // Right utility buttons
  drawButton(ctx, ui, 'btn_deck', w - 280, 10, 108, 32, `Deck (${state.run.deck.length}) [D]`, {
    font: FONT.small,
    onClick: () => actions.openDeckModal('FULL'),
  });
  drawButton(ctx, ui, 'btn_mute', w - 164, 10, 72, 32, state.audio.isMuted() ? 'Muted' : 'SFX [M]', {
    font: FONT.small,
    onClick: () => state.audio.toggleMute(),
  });
  drawButton(ctx, ui, 'btn_new', w - 84, 10, 70, 32, 'Restart', {
    font: FONT.small,
    onClick: () => actions.startNewRun(),
  });

  ctx.restore();
}

function drawCombatScreen(ctx, w, h, state, ui, time, actions) {
  const combat = state.combat;
  if (!combat) return;

  // --- SIGNATURE CHARGE HUD (Center Top) ---
  drawChargeIndicator(ctx, w / 2, 102, combat, time);

  // --- PLAYER (Left) ---
  const px = w * 0.21;
  const py = h * 0.44;
  drawRunesmith(ctx, px, py, time, combat.player.hitFlash, combat.player.block);

  // Player HP / Block / Statuses
  drawEntityBar(ctx, px, py + 76, 150, state.run.hp, state.run.maxHp, combat.player.block, 'Runesmith', {
    strength: combat.player.strength,
    dexterity: combat.player.dexterity,
    thorns: combat.player.thorns,
    weak: combat.player.weak,
    vulnerable: combat.player.vulnerable,
  });

  // --- ENEMIES (Right) ---
  const aliveOrAll = combat.enemies;
  const count = aliveOrAll.length;
  const spacing = count === 1 ? 0 : 195;
  const baseEx = count === 1 ? w * 0.74 : w * 0.67;

  for (let i = 0; i < count; i++) {
    const enemy = aliveOrAll[i];
    if (enemy.hp <= 0) continue;
    const ex = baseEx + i * spacing;
    const ey = h * 0.43;
    const isTarget = state.targetEnemyIdx === i;

    drawEnemyIntent(ctx, enemy, ex, ey - 84, combat);
    drawEnemySprite(ctx, enemy, ex, ey, time, isTarget);
    drawEntityBar(ctx, ex, ey + 76, 150, enemy.hp, enemy.maxHp, enemy.block, enemy.name, {
      strength: enemy.strength,
      burn: enemy.burn,
      weak: enemy.weak,
      vulnerable: enemy.vulnerable,
    });

    addHit(ui, `enemy_${i}`, ex - 65, ey - 70, 130, 150, () => {
      if (combat.selectedCardUid != null) {
        actions.playCard(combat.selectedCardUid, i);
      } else {
        state.targetEnemyIdx = i;
      }
    });
  }

  // --- FLOATING FX ---
  for (const f of combat.fx) {
    const p = f.age / f.ttl;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p);
    if (f.kind === 'text') {
      let fxX = px;
      let fxY = py - 40 - p * 45;
      if (f.enemy) {
        const idx = combat.enemies.indexOf(f.enemy);
        fxX = baseEx + idx * spacing;
        fxY = h * 0.43 - 40 - p * 45;
      }
      ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, fxX, fxY);
    } else if (f.kind === 'banner') {
      ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, w / 2, 166 - p * 18);
    } else if (f.kind === 'burst' && f.enemy) {
      const idx = combat.enemies.indexOf(f.enemy);
      const bx = baseEx + idx * spacing;
      const by = h * 0.43;
      ctx.strokeStyle = f.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, by, 16 + p * 50, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- BOTTOM CONTROLS: ENERGY, PILES, HAND, END TURN ---
  const handY = h - 196;

  // Energy Orb
  const exOrb = 72;
  const eyOrb = h - 118;
  ctx.save();
  ctx.fillStyle = combat.energy > 0 ? '#0e3a4d' : '#1b2234';
  ctx.strokeStyle = combat.energy > 0 ? PALETTE.cyan : PALETTE.border;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(exOrb, eyOrb, 38, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${combat.energy}/${combat.maxEnergy}`, exOrb, eyOrb - 3);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('ENERGY', exOrb, eyOrb + 18);
  ctx.restore();

  // Draw / Discard / Exhaust Pile Buttons
  drawButton(ctx, ui, 'pile_draw', 24, h - 60, 96, 36, `Draw: ${combat.drawPile.length}`, {
    font: FONT.small,
    onClick: () => actions.openDeckModal('DRAW'),
  });
  drawButton(ctx, ui, 'pile_discard', w - 216, h - 60, 102, 36, `Discard: ${combat.discardPile.length}`, {
    font: FONT.small,
    onClick: () => actions.openDeckModal('DISCARD'),
  });
  drawButton(ctx, ui, 'pile_exhaust', w - 106, h - 60, 88, 36, `Exh: ${combat.exhaustPile.length}`, {
    font: FONT.small,
    onClick: () => actions.openDeckModal('EXHAUST'),
  });

  // End Turn Button
  drawButton(ctx, ui, 'btn_end_turn', w - 166, h - 134, 146, 50, `END TURN`, {
    bg: '#38224a',
    hoverBg: '#4e2f69',
    accent: PALETTE.magenta,
    font: '700 16px "Segoe UI", system-ui, sans-serif',
    disabled: combat.phase !== 'PLAYER',
    onClick: () => actions.endTurn(),
  });

  // Hand of Cards
  const hand = combat.hand;
  const cardW = 148;
  const cardH = 184;
  const maxSpan = w - 340;
  const step = hand.length <= 1 ? 0 : Math.min(158, maxSpan / hand.length);
  const startX = w / 2 - ((hand.length - 1) * step + cardW) / 2;

  for (let i = 0; i < hand.length; i++) {
    const card = hand[i];
    const cx = startX + i * step;
    const hovered = ui.hoverId === `card_${card.uid}`;
    const selected = combat.selectedCardUid === card.uid;
    const cy = hovered || selected ? handY - 22 : handY;
    const playable = combat.phase === 'PLAYER' && card.cost <= combat.energy;
    const isCharged = card.element !== 'NEUTRAL' && combat.charge.chargedElement === card.element;

    drawCard(ctx, cx, cy, cardW, cardH, card, {
      playable,
      hovered,
      selected,
      isCharged,
      combat,
      targetEnemy: combat.enemies[state.targetEnemyIdx] ?? combat.enemies.find((e) => e.hp > 0),
      hotkey: i < 9 ? String(i + 1) : null,
    });

    addHit(ui, `card_${card.uid}`, cx, cy, cardW, cardH, () => {
      if (!playable) return;
      const aliveCount = combat.enemies.filter((e) => e.hp > 0).length;
      if (card.target === 'enemy' && aliveCount > 1 && combat.selectedCardUid !== card.uid) {
        combat.selectedCardUid = card.uid;
      } else {
        actions.playCard(card.uid, state.targetEnemyIdx);
      }
    });
  }
}

function drawChargeIndicator(ctx, cx, cy, combat, time) {
  const ch = combat.charge;
  const activeEl = ch.chargedElement ? ELEMENTS[ch.chargedElement] : ch.lastElement ? ELEMENTS[ch.lastElement] : null;
  const isCharged = Boolean(ch.chargedElement);

  const w = 390;
  const h = 64;
  const x = cx - w / 2;
  const y = cy - h / 2;

  ctx.save();
  ctx.fillStyle = isCharged ? activeEl.bg : 'rgba(20, 27, 45, 0.92)';
  ctx.strokeStyle = isCharged ? activeEl.color : activeEl ? activeEl.color : PALETTE.borderBright;
  ctx.lineWidth = isCharged ? 3 + Math.sin(time * 6) * 0.8 : 1.5;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();

  // 2 Charge Pip Sockets
  for (let i = 0; i < 2; i++) {
    const sx = x + 30 + i * 32;
    const sy = cy;
    const filled = isCharged || (ch.streak >= 1 && i === 0);
    ctx.fillStyle = filled && activeEl ? activeEl.color : '#0f1422';
    ctx.strokeStyle = activeEl ? activeEl.color : PALETTE.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (isCharged) {
    ctx.fillStyle = activeEl.color;
    ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${activeEl.symbol} ${activeEl.name.toUpperCase()} CHARGED!`, x + 84, cy - 10);
    ctx.fillStyle = PALETTE.text;
    ctx.font = FONT.small;
    ctx.fillText(`Next ${activeEl.name} card unleashes 2x / Bonus!`, x + 84, cy + 12);
  } else if (ch.streak === 1 && activeEl) {
    ctx.fillStyle = activeEl.color;
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`${activeEl.symbol} ${activeEl.name} Resonance (1/2)`, x + 84, cy - 10);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = FONT.small;
    ctx.fillText(`Play another ${activeEl.name} card to ignite CHARGE`, x + 84, cy + 12);
  } else {
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('RUNE CHARGE (0/2)', x + 84, cy - 10);
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = FONT.small;
    ctx.fillText('Play 2 same-element cards in a row to CHARGE', x + 84, cy + 12);
  }
  ctx.restore();
}

function drawEnemyIntent(ctx, enemy, x, y, combat) {
  const intent = enemy.intent;
  let icon = '⚔';
  let label = '';
  let color = PALETTE.danger;

  if (intent.type === 'attack') {
    const dmg = computeEnemyIntentDamage(combat, enemy, intent.value);
    icon = '⚔';
    label = `${dmg}`;
    color = PALETTE.danger;
  } else if (intent.type === 'multi_attack') {
    const dmg = computeEnemyIntentDamage(combat, enemy, intent.value);
    icon = '⚔';
    label = `${dmg}×${intent.hits}`;
    color = PALETTE.danger;
  } else if (intent.type === 'attack_defend') {
    const dmg = computeEnemyIntentDamage(combat, enemy, intent.value);
    icon = '⚔🛡';
    label = `${dmg} / ${intent.block}`;
    color = PALETTE.gold;
  } else if (intent.type === 'defend') {
    icon = '🛡';
    label = `${intent.block}`;
    color = PALETTE.block;
  } else if (intent.type === 'buff') {
    icon = '▲';
    label = `+${intent.strength} Str`;
    color = PALETTE.gold;
  } else if (intent.type === 'debuff') {
    icon = '☠';
    label = 'Hex';
    color = PALETTE.magenta;
  }

  ctx.save();
  ctx.fillStyle = 'rgba(13, 18, 30, 0.92)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  roundRect(ctx, x - 48, y - 18, 96, 32, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label}`, x, y - 2);
  ctx.restore();
}

function drawEntityBar(ctx, cx, y, w, hp, maxHp, block, name, statuses) {
  ctx.save();
  const x = cx - w / 2;
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name, cx, y - 10);

  // HP Bar
  ctx.fillStyle = '#1b1118';
  ctx.strokeStyle = PALETTE.borderBright;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, 18, 6);
  ctx.fill();
  ctx.stroke();

  const ratio = Math.max(0, Math.min(1, hp / maxHp));
  if (ratio > 0) {
    ctx.fillStyle = PALETTE.hp;
    roundRect(ctx, x + 2, y + 2, (w - 4) * ratio, 14, 4);
    ctx.fill();
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${hp}/${maxHp}`, cx, y + 9);

  if (block > 0) {
    ctx.fillStyle = '#0c4a6e';
    ctx.strokeStyle = PALETTE.block;
    roundRect(ctx, x - 38, y - 2, 34, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.block;
    ctx.fillText(`🛡${block}`, x - 21, y + 9);
  }

  // Status chips
  const chips = [];
  if (statuses.strength > 0) chips.push({ t: `Str+${statuses.strength}`, c: PALETTE.gold });
  if (statuses.dexterity > 0) chips.push({ t: `Dex+${statuses.dexterity}`, c: PALETTE.cyan });
  if (statuses.thorns > 0) chips.push({ t: `Thn+${statuses.thorns}`, c: PALETTE.block });
  if (statuses.burn > 0) chips.push({ t: `Burn ${statuses.burn}`, c: '#ff6b4a' });
  if (statuses.vulnerable > 0) chips.push({ t: `Vuln ${statuses.vulnerable}`, c: PALETTE.magenta });
  if (statuses.weak > 0) chips.push({ t: `Weak ${statuses.weak}`, c: '#c084fc' });

  if (chips.length > 0) {
    ctx.font = '600 11px "Segoe UI", system-ui, sans-serif';
    let sx = x;
    for (const ch of chips.slice(0, 3)) {
      ctx.fillStyle = ch.c;
      ctx.textAlign = 'left';
      ctx.fillText(ch.t, sx, y + 32);
      sx += 52;
    }
  }
  ctx.restore();
}

export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const el = ELEMENTS[card.element];
  const playable = opts.playable ?? true;
  const isCharged = opts.isCharged ?? false;

  ctx.save();
  ctx.globalAlpha = playable ? 1 : 0.55;
  ctx.fillStyle = isCharged ? el.bg : PALETTE.bgPanel;
  ctx.strokeStyle = opts.selected
    ? PALETTE.gold
    : isCharged
      ? el.color
      : opts.hovered
        ? PALETTE.cyan
        : el.color;
  ctx.lineWidth = isCharged || opts.selected ? 3 : opts.hovered ? 2.5 : 1.5;

  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();

  // Header strip
  ctx.fillStyle = 'rgba(11, 14, 23, 0.55)';
  roundRect(ctx, x + 5, y + 5, w - 10, 26, 6);
  ctx.fill();

  // Cost orb
  ctx.fillStyle = '#0e3a4d';
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + 17, y + 18, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(card.cost), x + 17, y + 18);

  // Element symbol
  ctx.fillStyle = el.color;
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(el.symbol, x + w - 16, y + 18);

  // Card Title
  ctx.fillStyle = card.upgraded ? PALETTE.heal : PALETTE.text;
  ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(card.upgraded ? `${card.name}+` : card.name, x + w / 2, y + 43);

  // Art window
  ctx.fillStyle = 'rgba(11, 14, 23, 0.5)';
  roundRect(ctx, x + 12, y + 54, w - 24, 48, 6);
  ctx.fill();
  drawCardArt(ctx, card, x + w / 2, y + 78, 17);

  // Type & Element label
  ctx.fillStyle = el.color;
  ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${el.name.toUpperCase()} • ${card.type.toUpperCase()}`, x + w / 2, y + 113);

  // Description (computed if in combat)
  let desc = formatCardDesc(card);
  if (opts.combat && (card.damage != null || card.damageFromBlock)) {
    const dynDmg = computeCardDamage(opts.combat, card, opts.targetEnemy, isCharged);
    desc = desc.replace(/\b\d+\s+dmg\b/, `${dynDmg} dmg`);
  }
  if (opts.combat && card.block != null) {
    const dynBlk = computeCardBlock(opts.combat, card, isCharged);
    desc = desc.replace(/\b\d+\s+Block\b/, `${dynBlk} Block`);
  }

  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
  wrapText(ctx, desc, x + w / 2, y + 128, w - 18, 13);

  if (isCharged && card.chargeDesc) {
    ctx.fillStyle = el.color;
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('★ CHARGED ACTIVE ★', x + w / 2, y + h - 13);
  } else if (opts.hotkey) {
    ctx.fillStyle = PALETTE.textMuted;
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`[${opts.hotkey}]`, x + w - 16, y + h - 11);
  }

  ctx.restore();
}

function drawMapScreen(ctx, w, h, state, ui, time, actions) {
  const map = state.run.map;
  const reachable = new Set(getReachableNodeIds(map));

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = FONT.display;
  ctx.fillText('THE CRACKED FIRMAMENT — CHOOSE YOUR PATH', w / 2, 86);

  ctx.fillStyle = PALETTE.textDim;
  ctx.font = FONT.body;
  ctx.fillText('Click a glowing room node to advance toward The Sky-Shatterer (Floor 13 Boss)', w / 2, 114);

  const leftPad = 74;
  const rightPad = 74;
  const topPad = 148;
  const botPad = 110;
  const mapW = w - leftPad - rightPad;
  const mapH = h - topPad - botPad;

  const posOf = (node) => ({
    x: leftPad + (node.row / (map.layers - 1)) * mapW,
    y: topPad + node.xNorm * mapH,
  });

  // Draw edges
  for (const row of map.grid) {
    for (const node of row) {
      const p1 = posOf(node);
      for (const nextId of node.next) {
        const nextNode = map.grid[node.row + 1]?.find((n) => n.id === nextId);
        if (!nextNode) continue;
        const p2 = posOf(nextNode);
        const isActiveEdge = node.id === map.currentNodeId && reachable.has(nextId);
        ctx.strokeStyle = isActiveEdge
          ? PALETTE.cyan
          : node.visited && nextNode.visited
            ? PALETTE.gold
            : 'rgba(82, 103, 158, 0.35)';
        ctx.lineWidth = isActiveEdge ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }
  }

  // Draw nodes
  for (const row of map.grid) {
    for (const node of row) {
      const p = posOf(node);
      const info = NODE_TYPES[node.type];
      const isReachable = reachable.has(node.id);
      const isCurrent = node.id === map.currentNodeId;
      const hovered = ui.hoverId === `map_${node.id}`;
      const r = node.type === 'BOSS' ? 28 : 20;

      if (isReachable) {
        ctx.strokeStyle = PALETTE.cyan;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 6 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = node.visited ? '#151c2e' : hovered ? '#2c395c' : '#1b243b';
      ctx.strokeStyle = isCurrent ? PALETTE.gold : isReachable ? PALETTE.cyan : info.color;
      ctx.lineWidth = isReachable || isCurrent ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = node.visited ? PALETTE.textMuted : info.color;
      ctx.font = node.type === 'BOSS' ? '700 22px "Segoe UI", system-ui, sans-serif' : '700 16px "Segoe UI", system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(node.visited ? '✓' : info.symbol, p.x, p.y);

      if (isReachable || hovered || node.type === 'BOSS') {
        ctx.fillStyle = isReachable ? PALETTE.cyan : PALETTE.textDim;
        ctx.font = FONT.small;
        ctx.fillText(info.label, p.x, p.y + r + 14);
      }

      if (isReachable) {
        addHit(ui, `map_${node.id}`, p.x - r - 6, p.y - r - 6, (r + 6) * 2, (r + 6) * 2, () => {
          actions.enterMapNode(node.id);
        });
      }
    }
  }

  // Legend
  const legendItems = Object.values(NODE_TYPES);
  let lx = w / 2 - (legendItems.length * 105) / 2;
  const ly = h - 42;
  ctx.textAlign = 'left';
  for (const item of legendItems) {
    ctx.fillStyle = item.color;
    ctx.font = FONT.small;
    ctx.fillText(`${item.symbol} ${item.label}`, lx, ly);
    lx += 105;
  }
  ctx.restore();
}

function drawRewardScreen(ctx, w, h, state, ui, actions) {
  const rew = state.reward;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = FONT.display;
  ctx.fillText('VICTORY — CLAIM YOUR SPOILS', w / 2, 100);

  ctx.fillStyle = PALETTE.textDim;
  ctx.font = FONT.body;
  ctx.fillText(`Earned +${rew.goldEarned} Gold${rew.relic ? ` and Relic: ${rew.relic.name}!` : ''}`, w / 2, 134);

  if (rew.cards.length > 0) {
    ctx.fillStyle = PALETTE.cyan;
    ctx.font = FONT.title;
    ctx.fillText('Choose 1 Rune Card to Forge into Your Deck', w / 2, 182);

    const cardW = 166;
    const cardH = 212;
    const gap = 36;
    const startX = w / 2 - (rew.cards.length * cardW + (rew.cards.length - 1) * gap) / 2;
    const cy = 216;

    for (let i = 0; i < rew.cards.length; i++) {
      const card = rew.cards[i];
      const cx = startX + i * (cardW + gap);
      const hid = `rew_card_${i}`;
      drawCard(ctx, cx, cy, cardW, cardH, card, {
        playable: true,
        hovered: ui.hoverId === hid,
        hotkey: String(i + 1),
      });
      addHit(ui, hid, cx, cy, cardW, cardH, () => actions.pickRewardCard(i));
    }
  } else {
    ctx.fillStyle = PALETTE.heal;
    ctx.font = FONT.title;
    ctx.fillText('Card Added to Your Deck!', w / 2, 290);
  }

  drawButton(ctx, ui, 'btn_skip_rew', w / 2 - 120, h - 110, 240, 46, rew.cards.length > 0 ? 'Skip Card & Continue' : 'Continue to Map', {
    accent: PALETTE.cyan,
    font: '700 16px "Segoe UI", system-ui, sans-serif',
    onClick: () => actions.finishReward(),
  });
  ctx.restore();
}

function drawShopScreen(ctx, w, h, state, ui, actions) {
  const shop = state.shop;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = FONT.display;
  ctx.fillText('RUNESMITH MERCHANT', w / 2, 92);

  ctx.fillStyle = PALETTE.textDim;
  ctx.font = FONT.body;
  ctx.fillText(`Purse: ${state.run.gold} Gold — Acquire new runes, relics, or purge weak cards`, w / 2, 122);

  // Cards for sale
  const cardW = 152;
  const cardH = 190;
  const startX = 110;
  for (let i = 0; i < shop.cards.length; i++) {
    const item = shop.cards[i];
    const cx = startX + i * 184;
    const cy = 165;
    if (item.sold) {
      ctx.fillStyle = 'rgba(20, 26, 44, 0.5)';
      ctx.strokeStyle = PALETTE.border;
      roundRect(ctx, cx, cy, cardW, cardH, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = PALETTE.textMuted;
      ctx.font = FONT.title;
      ctx.fillText('SOLD', cx + cardW / 2, cy + cardH / 2);
      continue;
    }
    const canBuy = state.run.gold >= item.price;
    const hid = `shop_card_${i}`;
    drawCard(ctx, cx, cy, cardW, cardH, item.card, {
      playable: canBuy,
      hovered: ui.hoverId === hid,
    });
    drawButton(ctx, ui, `shop_buy_${i}`, cx + 16, cy + cardH + 10, cardW - 32, 32, `${item.price}g`, {
      disabled: !canBuy,
      accent: PALETTE.gold,
      textColor: PALETTE.gold,
      onClick: () => actions.buyShopCard(i),
    });
    if (canBuy) {
      addHit(ui, hid, cx, cy, cardW, cardH, () => actions.buyShopCard(i));
    }
  }

  // Relics + Card Removal Service on the right
  const rightX = w - 410;
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = FONT.title;
  ctx.fillText('Relics & Forge Services', rightX, 178);

  for (let i = 0; i < shop.relics.length; i++) {
    const item = shop.relics[i];
    const ry = 200 + i * 78;
    const canBuy = !item.sold && state.run.gold >= item.price;
    drawButton(
      ctx,
      ui,
      `shop_relic_${i}`,
      rightX,
      ry,
      340,
      64,
      item.sold ? `${item.relic.name} — SOLD` : `${item.relic.symbol} ${item.relic.name} (${item.price}g)`,
      {
        disabled: !canBuy,
        accent: item.relic.color,
        onClick: () => actions.buyShopRelic(i),
      },
    );
    if (!item.sold) {
      ctx.fillStyle = PALETTE.textDim;
      ctx.font = FONT.small;
      ctx.fillText(item.relic.desc, rightX + 12, ry + 50);
    }
  }

  // Card Removal Service (REQUIRED!)
  const remY = 368;
  const canRemove = !shop.removed && state.run.gold >= shop.removePrice && state.run.deck.length > 1;
  drawButton(
    ctx,
    ui,
    'shop_remove',
    rightX,
    remY,
    340,
    68,
    shop.removed ? 'Card Purge Used' : `Purge a Card from Deck (${shop.removePrice}g)`,
    {
      disabled: !canRemove,
      bg: '#2b1933',
      hoverBg: '#3e234a',
      accent: PALETTE.magenta,
      font: '700 15px "Segoe UI", system-ui, sans-serif',
      onClick: () => actions.openShopRemove(),
    },
  );

  drawButton(ctx, ui, 'btn_leave_shop', w / 2 - 110, h - 96, 220, 46, 'Leave Shop', {
    accent: PALETTE.cyan,
    font: '700 16px "Segoe UI", system-ui, sans-serif',
    onClick: () => actions.returnToMap(),
  });
  ctx.restore();
}

function drawRestScreen(ctx, w, h, state, ui, actions) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.heal;
  ctx.font = FONT.display;
  ctx.fillText('RUNESMITH SANCTUARY', w / 2, 110);

  ctx.fillStyle = PALETTE.textDim;
  ctx.font = FONT.body;
  ctx.fillText('Catch your breath by the forge. Choose one blessing:', w / 2, 144);

  const healAmt = Math.round(state.run.maxHp * 0.3);
  drawButton(ctx, ui, 'rest_heal', w / 2 - 290, 220, 260, 140, `Rest & Mend (+${healAmt} HP)`, {
    bg: '#142d2b',
    hoverBg: '#1b403c',
    accent: PALETTE.heal,
    font: '700 18px "Segoe UI", system-ui, sans-serif',
    onClick: () => actions.restHeal(healAmt),
  });

  const upgradable = state.run.deck.some((c) => !c.upgraded);
  drawButton(ctx, ui, 'rest_upgrade', w / 2 + 30, 220, 260, 140, 'Temper Rune (Upgrade Card)', {
    bg: '#1c2842',
    hoverBg: '#27385c',
    accent: PALETTE.cyan,
    font: '700 18px "Segoe UI", system-ui, sans-serif',
    disabled: !upgradable,
    onClick: () => actions.openRestUpgrade(),
  });
  ctx.restore();
}

function drawEventScreen(ctx, w, h, state, ui, actions) {
  const ev = state.event;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = FONT.display;
  ctx.fillText(ev.title, w / 2, 116);

  ctx.fillStyle = PALETTE.bgPanel;
  ctx.strokeStyle = PALETTE.borderBright;
  roundRect(ctx, w / 2 - 340, 152, 680, 110, 12);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '500 16px "Segoe UI", system-ui, sans-serif';
  wrapText(ctx, ev.desc, w / 2, 186, 620, 24);

  if (state.eventResult) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = FONT.title;
    ctx.fillText(state.eventResult, w / 2, 320);
    drawButton(ctx, ui, 'btn_ev_done', w / 2 - 110, 390, 220, 48, 'Continue to Map', {
      accent: PALETTE.cyan,
      onClick: () => actions.returnToMap(),
    });
  } else {
    for (let i = 0; i < ev.choices.length; i++) {
      const ch = ev.choices[i];
      const disabled = ch.goldCost && state.run.gold < ch.goldCost;
      drawButton(ctx, ui, `ev_ch_${i}`, w / 2 - 260, 296 + i * 66, 520, 50, ch.label, {
        disabled,
        accent: PALETTE.cyan,
        onClick: () => actions.resolveEventChoice(i),
      });
    }
  }
  ctx.restore();
}

function drawEndScreen(ctx, w, h, state, ui, actions) {
  const won = state.run.victory;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? PALETTE.gold : PALETTE.danger;
  ctx.font = '800 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(won ? 'THE SKY IS MENDED — VICTORY!' : 'RUNE SHATTERED — DEFEAT', w / 2, 180);

  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`Floor Reached: ${state.run.floor}/13  •  Deck Size: ${state.run.deck.length}  •  Relics: ${state.run.relics.length}`, w / 2, 246);
  ctx.fillText(`Run Seed: ${state.seed}`, w / 2, 280);

  drawButton(ctx, ui, 'btn_play_again', w / 2 - 130, 350, 260, 54, 'PLAY NEW RUN', {
    bg: '#1c3b57',
    hoverBg: '#25527a',
    accent: PALETTE.cyan,
    font: '700 18px "Segoe UI", system-ui, sans-serif',
    onClick: () => actions.startNewRun(),
  });
  ctx.restore();
}

function drawModal(ctx, w, h, state, ui, actions) {
  const m = state.modal;
  ctx.save();
  ctx.fillStyle = 'rgba(7, 9, 16, 0.88)';
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = 'center';
  ctx.fillStyle = m.mode === 'REMOVE' ? PALETTE.magenta : PALETTE.cyan;
  ctx.font = FONT.display;
  ctx.fillText(m.title, w / 2, 54);

  const cards = m.cards;
  const cols = 6;
  const cardW = 140;
  const cardH = 172;
  const gapX = 18;
  const gapY = 18;
  const gridW = cols * cardW + (cols - 1) * gapX;
  const startX = w / 2 - gridW / 2;
  const startY = 92;

  for (let i = 0; i < cards.length; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cx = startX + col * (cardW + gapX);
    const cy = startY + row * (cardH + gapY);
    if (cy + cardH > h - 70) break;
    const card = cards[i];
    const hid = `modal_card_${card.uid}`;
    const selectable =
      m.mode === 'REMOVE' || (m.mode === 'UPGRADE' && !card.upgraded);

    drawCard(ctx, cx, cy, cardW, cardH, card, {
      playable: selectable || m.mode === 'VIEW',
      hovered: ui.hoverId === hid,
    });

    if (selectable) {
      addHit(ui, hid, cx, cy, cardW, cardH, () => actions.onModalCardPick(card));
    }
  }

  drawButton(ctx, ui, 'btn_close_modal', w / 2 - 90, h - 56, 180, 40, 'Close [Esc]', {
    accent: PALETTE.cyan,
    onClick: () => actions.closeModal(),
  });
  ctx.restore();
}
