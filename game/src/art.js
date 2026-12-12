// Original procedural Canvas 2D art for RUNEFALL: cracked sky, Runesmith, enemies, and card emblems.
import { ELEMENTS, PALETTE } from './palette.js';

export function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = String(text).split(' ');
  let line = '';
  let cy = y;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = words[i];
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
  return cy + lineH;
}

export function createShards(rng, count = 28) {
  const els = ['EMBER', 'FROST', 'STORM', 'VOID'];
  const list = [];
  for (let i = 0; i < count; i++) {
    list.push({
      x: rng(),
      y: rng(),
      speed: 0.015 + rng() * 0.035,
      size: 4 + rng() * 7,
      rot: rng() * Math.PI * 2,
      rotSpeed: (rng() - 0.5) * 1.4,
      el: els[Math.floor(rng() * els.length)],
      alpha: 0.18 + rng() * 0.35,
    });
  }
  return list;
}

export function drawSkyBackdrop(ctx, w, h, time, shards) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#090c15');
  grad.addColorStop(0.55, '#12182b');
  grad.addColorStop(1, '#1a1f36');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Cracked firmament rift in upper sky
  ctx.save();
  ctx.strokeStyle = 'rgba(34, 230, 255, 0.16)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.22, 0);
  ctx.lineTo(w * 0.36, h * 0.14);
  ctx.lineTo(w * 0.48, h * 0.11);
  ctx.lineTo(w * 0.63, h * 0.23);
  ctx.lineTo(w * 0.78, h * 0.08);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(240, 66, 255, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.48, h * 0.11);
  ctx.lineTo(w * 0.53, h * 0.29);
  ctx.lineTo(w * 0.43, h * 0.38);
  ctx.stroke();
  ctx.restore();

  // Falling rune shards
  for (const s of shards) {
    const sy = ((s.y + time * s.speed) % 1.1) - 0.05;
    const sx = s.x * w + Math.sin(time * 0.7 + s.rot) * 12;
    const py = sy * h;
    ctx.save();
    ctx.translate(sx, py);
    ctx.rotate(s.rot + time * s.rotSpeed);
    ctx.globalAlpha = s.alpha;
    ctx.fillStyle = ELEMENTS[s.el].color;
    ctx.beginPath();
    ctx.moveTo(0, -s.size);
    ctx.lineTo(s.size * 0.65, 0);
    ctx.lineTo(0, s.size);
    ctx.lineTo(-s.size * 0.65, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Subtle floor horizon
  ctx.fillStyle = 'rgba(11, 14, 23, 0.72)';
  ctx.fillRect(0, h * 0.58, w, h * 0.42);
  ctx.strokeStyle = 'rgba(82, 103, 158, 0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.58);
  ctx.lineTo(w, h * 0.58);
  ctx.stroke();
}

export function drawRunesmith(ctx, x, y, time, hitFlash, block) {
  ctx.save();
  ctx.translate(x, y);
  const bob = Math.sin(time * 2.4) * 3;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 62, 42, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Block aura
  if (block > 0) {
    ctx.strokeStyle = PALETTE.block;
    ctx.lineWidth = 2.5;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.beginPath();
    ctx.arc(0, bob, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Cloak / body
  ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#253152';
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-28, 56);
  ctx.lineTo(-20, -10 + bob);
  ctx.lineTo(0, -28 + bob);
  ctx.lineTo(22, -10 + bob);
  ctx.lineTo(30, 56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hood & glowing eyes
  ctx.fillStyle = hitFlash > 0 ? '#ffffff' : '#182038';
  ctx.beginPath();
  ctx.arc(0, -24 + bob, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath();
  ctx.arc(-6, -24 + bob, 3, 0, Math.PI * 2);
  ctx.arc(7, -24 + bob, 3, 0, Math.PI * 2);
  ctx.fill();

  // Floating Runesmith Hammer
  const hx = 38;
  const hy = -6 + Math.sin(time * 3.2) * 5;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.3 + Math.sin(time * 2) * 0.08);
  ctx.fillStyle = '#64748b';
  ctx.fillRect(-3, -6, 6, 36);
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 1.8;
  roundRect(ctx, -16, -22, 32, 18, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.magenta;
  ctx.beginPath();
  ctx.arc(0, -13, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
}

export function drawEnemySprite(ctx, enemy, x, y, time, isTargeted) {
  ctx.save();
  ctx.translate(x, y);
  const bob = Math.sin(time * 2.6 + x * 0.02) * 4;
  const scale = enemy.boss ? 1.35 : enemy.elite ? 1.15 : 1.0;
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 58, 38, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isTargeted) {
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, bob, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const fill = enemy.hitFlash > 0 ? '#ffffff' : enemy.color;
  const accent = enemy.hitFlash > 0 ? '#ffffff' : enemy.accent;

  ctx.fillStyle = fill;
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;

  if (enemy.shape === 'mite' || enemy.shape === 'hound') {
    ctx.beginPath();
    ctx.moveTo(-30, 32 + bob);
    ctx.lineTo(-18, -12 + bob);
    ctx.lineTo(0, -24 + bob);
    ctx.lineTo(22, -8 + bob);
    ctx.lineTo(32, 32 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemy.shape === 'wisp' || enemy.shape === 'herald') {
    ctx.beginPath();
    ctx.moveTo(0, -38 + bob);
    ctx.lineTo(28, -4 + bob);
    ctx.lineTo(0, 36 + bob);
    ctx.lineTo(-28, -4 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemy.shape === 'boss') {
    // Sky-Shatterer: floating crowned archon with orbiting shards
    ctx.beginPath();
    ctx.moveTo(0, -52 + bob);
    ctx.lineTo(38, -14 + bob);
    ctx.lineTo(24, 44 + bob);
    ctx.lineTo(-24, 44 + bob);
    ctx.lineTo(-38, -14 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const a = time * 1.6 + (i * Math.PI) / 2;
      const ox = Math.cos(a) * 52;
      const oy = Math.sin(a) * 26 + bob;
      ctx.fillStyle = i % 2 === 0 ? PALETTE.cyan : PALETTE.magenta;
      ctx.beginPath();
      ctx.moveTo(ox, oy - 9);
      ctx.lineTo(ox + 6, oy);
      ctx.lineTo(ox, oy + 9);
      ctx.lineTo(ox - 6, oy);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Golem / Colossus / Sentinel / Stalker
    roundRect(ctx, -28, -32 + bob, 56, 72, 10);
    ctx.fill();
    ctx.stroke();
  }

  // Glowing rune core / eyes
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(-9, -6 + bob, 4, 0, Math.PI * 2);
  ctx.arc(9, -6 + bob, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawCardArt(ctx, card, cx, cy, size) {
  const el = ELEMENTS[card.element];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = el.color;
  ctx.fillStyle = el.glow;
  ctx.lineWidth = 2;

  if (card.element === 'EMBER') {
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.72, size * 0.2);
    ctx.lineTo(0, size * 0.85);
    ctx.lineTo(-size * 0.72, size * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (card.element === 'FROST') {
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(0, size);
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (card.element === 'STORM') {
    ctx.beginPath();
    ctx.moveTo(size * 0.2, -size);
    ctx.lineTo(-size * 0.45, 0);
    ctx.lineTo(size * 0.1, 0);
    ctx.lineTo(-size * 0.2, size);
    ctx.lineTo(size * 0.45, -size * 0.1);
    ctx.lineTo(-size * 0.05, -size * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (card.element === 'VOID') {
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.75, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0b0e17';
    ctx.beginPath();
    ctx.arc(size * 0.22, -size * 0.15, size * 0.42, 0, Math.PI * 2);
    ctx.fill();
  } else {
    roundRect(ctx, -size * 0.65, -size * 0.45, size * 1.3, size * 0.9, 4);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
