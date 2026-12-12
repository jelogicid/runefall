// Turn-based Combat Engine with CHARGE rune-resonance mechanic, intents, and piles.
import { shuffle } from './rng.js';
import { ELEMENTS } from './palette.js';

export function createCombatState(run, enemies, rng) {
  const combat = {
    rng,
    turn: 1,
    phase: 'PLAYER', // 'PLAYER' | 'ENEMY' | 'VICTORY' | 'DEFEAT'
    player: {
      block: 0,
      strength: 0,
      dexterity: 0,
      weak: 0,
      vulnerable: 0,
      thorns: 0,
      powers: {
        emberBurnBonus: 0,
        turnBlock: 0,
        chargeDraw: 0,
        voidStrength: 0,
      },
      hitFlash: 0,
    },
    energy: 3,
    maxEnergy: 3,
    drawPile: shuffle(rng, run.deck.map((c) => ({ ...c }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemies,
    selectedCardUid: null,
    charge: {
      lastElement: null,
      streak: 0,
      chargedElement: null,
      pulse: 0,
    },
    fx: [], // floating numbers & particles
    banner: null,
    cardsPlayedThisTurn: 0,
  };

  applyStartOfCombatRelics(run, combat);
  drawCards(combat, 5 + (hasRelic(run, 'cinder_totem') ? 1 : 0));
  return combat;
}

function hasRelic(run, id) {
  return run.relics.some((r) => r.id === id);
}

function applyStartOfCombatRelics(run, combat) {
  if (hasRelic(run, 'fractured_astrolabe')) combat.energy += 1;
  if (hasRelic(run, 'frostglass_lens')) combat.player.block += 6;
  if (hasRelic(run, 'anvil_shard')) combat.player.strength += 1;
  if (hasRelic(run, 'aether_vial')) combat.player.dexterity += 1;
}

export function drawCards(combat, count) {
  for (let i = 0; i < count; i++) {
    if (combat.hand.length >= 10) break;
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) break;
      combat.drawPile = shuffle(combat.rng, combat.discardPile);
      combat.discardPile = [];
    }
    const card = combat.drawPile.pop();
    if (card) combat.hand.push(card);
  }
}

export function computeCardDamage(combat, card, target, isCharged) {
  if (card.damage == null && !card.damageFromBlock) return 0;
  let base = card.damage ?? 0;
  if (card.damageFromBlock) {
    base += isCharged ? combat.player.block : Math.floor(combat.player.block / 2);
  }
  if (card.bonusIfAnyCharged && combat.charge.chargedElement) {
    base += card.bonusIfAnyCharged;
  }
  if (isCharged && card.chargeMult && !card.damageFromBlock && card.id !== 'arc_flurry' && card.id !== 'skyfall_judgment') {
    base *= card.chargeMult;
  }
  let dmg = base + combat.player.strength;
  if (combat.player.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (target && target.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function computeCardBlock(combat, card, isCharged) {
  if (card.block == null) return 0;
  let base = card.block;
  if (isCharged && card.chargeMult) base *= card.chargeMult;
  return Math.max(0, base + combat.player.dexterity);
}

export function computeEnemyIntentDamage(combat, enemy, rawValue) {
  let dmg = rawValue + enemy.strength;
  if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (combat.player.vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function canPlayCard(combat, card) {
  if (combat.phase !== 'PLAYER') return false;
  if (card.cost > combat.energy) return false;
  if (card.hpCost && card.hpCost <= 0) return true;
  return true;
}

export function playCard(run, combat, cardUid, targetEnemyIdx = 0, audio = null) {
  const idx = combat.hand.findIndex((c) => c.uid === cardUid);
  if (idx === -1) return false;
  const card = combat.hand[idx];
  if (!canPlayCard(combat, card)) return false;

  const aliveEnemies = combat.enemies.filter((e) => e.hp > 0);
  if (aliveEnemies.length === 0) return false;

  let target = combat.enemies[targetEnemyIdx];
  if (!target || target.hp <= 0) {
    target = aliveEnemies[0];
  }

  combat.energy -= card.cost;
  combat.hand.splice(idx, 1);
  combat.selectedCardUid = null;
  combat.cardsPlayedThisTurn++;

  const el = card.element;
  const isElemental = el !== 'NEUTRAL';
  const wasCharged = isElemental && combat.charge.chargedElement === el;

  // Resolve HP cost
  if (card.hpCost && !(wasCharged && card.id === 'soul_ledger')) {
    run.hp = Math.max(1, run.hp - card.hpCost);
    spawnFx(combat, 'text', { side: 'player', text: `-${card.hpCost} HP`, color: '#fb7185' });
  }

  // Block
  if (card.block != null || (wasCharged && (card.id === 'chill_snap' || card.id === 'static_surge'))) {
    let blk = computeCardBlock(combat, card, wasCharged);
    if (wasCharged && (card.id === 'chill_snap' || card.id === 'static_surge')) {
      blk += 6 + combat.player.dexterity;
    }
    if (blk > 0) {
      combat.player.block += blk;
      spawnFx(combat, 'text', { side: 'player', text: `+${blk} Block`, color: '#38bdf8' });
      audio?.play('block');
    }
  }
  if (wasCharged && card.id === 'permafrost_aegis') {
    combat.player.block += 12;
    spawnFx(combat, 'text', { side: 'player', text: '+12 Block', color: '#38bdf8' });
  }

  // Damage
  if (card.damage != null || card.damageFromBlock) {
    let hits = card.hits ?? 1;
    if (wasCharged && card.id === 'arc_flurry') hits += 2;
    if (wasCharged && card.id === 'skyfall_judgment') hits = 4;

    const targets = card.target === 'all' ? combat.enemies.filter((e) => e.hp > 0) : [target];
    for (let h = 0; h < hits; h++) {
      for (const t of targets) {
        if (t.hp <= 0) continue;
        const dmg = computeCardDamage(combat, card, t, wasCharged);
        applyDamageToEnemy(combat, t, dmg, Boolean(card.pierce), el);
      }
    }
    audio?.play(el === 'EMBER' ? 'ember' : el === 'STORM' ? 'storm' : el === 'VOID' ? 'void' : 'hit');
  }

  // Burn
  const burnTargets =
    card.target === 'all' || (wasCharged && card.id === 'cinder_cleave')
      ? combat.enemies.filter((e) => e.hp > 0)
      : [target];
  let burnAmt = card.burn ?? 0;
  if (wasCharged && card.burn && card.chargeMult) burnAmt *= card.chargeMult;
  if (wasCharged && card.id === 'cinder_cleave') burnAmt += 3;
  if (wasCharged && card.id === 'slag_hammer') burnAmt += 4;
  if (burnAmt > 0 && el === 'EMBER') burnAmt += combat.player.powers.emberBurnBonus;
  if (burnAmt > 0) {
    for (const t of burnTargets) {
      if (t.hp > 0) {
        t.burn += burnAmt;
        spawnFx(combat, 'text', { enemy: t, text: `+${burnAmt} Burn`, color: '#ff6b4a' });
      }
    }
  }

  // Weak & Vulnerable
  const statusTargets =
    card.target === 'all' || (wasCharged && card.id === 'entropy_hex')
      ? combat.enemies.filter((e) => e.hp > 0)
      : [target];

  let vulnAmt = card.vulnerable ?? 0;
  if (wasCharged && card.id === 'void_lash') vulnAmt += 1;
  if (wasCharged && card.id === 'rift_pierce') vulnAmt += 2;
  if (vulnAmt > 0) {
    for (const t of statusTargets) {
      if (t.hp > 0) {
        t.vulnerable += vulnAmt;
        spawnFx(combat, 'text', { enemy: t, text: `+${vulnAmt} Vuln`, color: '#f042ff' });
      }
    }
  }

  if (card.weak) {
    for (const t of statusTargets) {
      if (t.hp > 0) {
        t.weak += card.weak;
        spawnFx(combat, 'text', { enemy: t, text: `+${card.weak} Weak`, color: '#c084fc' });
      }
    }
  }

  // Self buffs / heal / energy / draw
  if (card.strength) {
    const str = wasCharged && card.id === 'hearth_mantle' ? card.strength * 2 : card.strength;
    combat.player.strength += str;
    spawnFx(combat, 'text', { side: 'player', text: `+${str} Str`, color: '#fbbf24' });
  }
  if (wasCharged && (card.id === 'crucible_heart' || card.id === 'eclipse_pact')) {
    combat.player.strength += 2;
    spawnFx(combat, 'text', { side: 'player', text: '+2 Str', color: '#fbbf24' });
  }
  if (card.dexterity || (wasCharged && card.id === 'ice_bastion')) {
    const dex =
      wasCharged && card.id === 'mirror_frost'
        ? (card.dexterity ?? 0) * 2
        : (card.dexterity ?? 0) + (wasCharged && card.id === 'ice_bastion' ? 1 : 0);
    combat.player.dexterity += dex;
    spawnFx(combat, 'text', { side: 'player', text: `+${dex} Dex`, color: '#22e6ff' });
  }
  if (card.thorns) {
    const th = wasCharged && card.id === 'rime_barrier' ? card.thorns * 2 : card.thorns;
    combat.player.thorns += th;
    spawnFx(combat, 'text', { side: 'player', text: `+${th} Thorns`, color: '#38bdf8' });
  }
  if (card.heal || (wasCharged && card.id === 'void_singularity')) {
    let healAmt = card.heal ?? 0;
    if (wasCharged && card.id === 'null_siphon') healAmt *= 2;
    if (wasCharged && card.id === 'void_singularity') healAmt += 5;
    run.hp = Math.min(run.maxHp, run.hp + healAmt);
    spawnFx(combat, 'text', { side: 'player', text: `+${healAmt} HP`, color: '#34d399' });
  }

  let eGain = card.energyGain ?? 0;
  if (wasCharged && card.id === 'kindling_rite') eGain = 2;
  if (wasCharged && card.id === 'sky_capacitor') eGain = 3;
  if (wasCharged && card.id === 'soul_ledger') eGain = 2;
  if (wasCharged && ['forge_flare', 'sunshard_nova', 'thunder_arc', 'tempest_coil', 'static_surge', 'storm_dynamo'].includes(card.id)) {
    eGain += 1;
  }
  if (eGain > 0) {
    combat.energy += eGain;
    spawnFx(combat, 'text', { side: 'player', text: `+${eGain} Energy`, color: '#22e6ff' });
  }

  let drawAmt = card.draw ?? 0;
  if (wasCharged && ['storm_bolt', 'chill_snap', 'gale_step', 'absolute_zero'].includes(card.id)) {
    drawAmt = Math.max(drawAmt + 1, 2);
  }
  if (wasCharged && card.id === 'sky_capacitor') drawAmt += 1;
  if (drawAmt > 0) drawCards(combat, drawAmt);

  if (card.power) {
    for (const [k, v] of Object.entries(card.power)) {
      combat.player.powers[k] = (combat.player.powers[k] ?? 0) + v;
    }
    spawnFx(combat, 'text', { side: 'player', text: `${card.name} Active`, color: ELEMENTS[el].color });
  }

  // Update CHARGE state
  updateChargeState(run, combat, card, wasCharged, audio);

  // Move card to discard or exhaust (Power cards stay out of piles)
  const shouldExhaust = card.exhaust && !(wasCharged && card.id === 'abyssal_echo');
  if (card.type === 'Power') {
    // Powers leave the deck for this combat
  } else if (shouldExhaust) {
    combat.exhaustPile.push(card);
  } else {
    combat.discardPile.push(card);
  }

  checkCombatOutcome(run, combat, audio);
  return true;
}

function updateChargeState(run, combat, card, wasCharged, audio) {
  const el = card.element;
  if (el === 'NEUTRAL') {
    if (!card.preserveCharge) {
      combat.charge.lastElement = null;
      combat.charge.streak = 0;
      combat.charge.chargedElement = null;
    }
    return;
  }

  if (wasCharged) {
    // Consumed charge! Start a fresh 1-streak of this element
    combat.charge.chargedElement = null;
    combat.charge.lastElement = el;
    combat.charge.streak = 1;
    combat.charge.pulse = 1.0;
    spawnFx(combat, 'banner', { text: `${ELEMENTS[el].name.toUpperCase()} SURGE!`, color: ELEMENTS[el].color });
    return;
  }

  if (combat.charge.lastElement === el) {
    combat.charge.streak = 2;
    combat.charge.chargedElement = el;
    combat.charge.pulse = 1.2;
    audio?.play('charge');
    spawnFx(combat, 'banner', { text: `${ELEMENTS[el].name.toUpperCase()} CHARGED!`, color: ELEMENTS[el].color });

    // Trigger Charge Powers & Relics
    if (combat.player.powers.chargeDraw > 0) {
      drawCards(combat, combat.player.powers.chargeDraw);
    }
    if (el === 'VOID' && combat.player.powers.voidStrength > 0) {
      combat.player.strength += combat.player.powers.voidStrength;
    }
    if (el === 'EMBER' && hasRelic(run, 'ember_crucible')) {
      for (const e of combat.enemies) {
        if (e.hp > 0) applyDamageToEnemy(combat, e, 4, false, 'EMBER');
      }
    }
    if (el === 'STORM' && hasRelic(run, 'stormcoil_ring')) {
      combat.energy += 1;
      spawnFx(combat, 'text', { side: 'player', text: '+1 Energy', color: '#c084fc' });
    }
    if (el === 'VOID' && hasRelic(run, 'void_pendulum')) {
      run.hp = Math.min(run.maxHp, run.hp + 3);
      spawnFx(combat, 'text', { side: 'player', text: '+3 HP', color: '#34d399' });
    }
  } else {
    combat.charge.lastElement = el;
    combat.charge.streak = 1;
    combat.charge.chargedElement = null;
  }
}

export function applyDamageToEnemy(combat, enemy, amount, pierce = false, element = 'NEUTRAL') {
  let rem = amount;
  if (!pierce && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, rem);
    enemy.block -= absorbed;
    rem -= absorbed;
  }
  if (rem > 0) {
    enemy.hp = Math.max(0, enemy.hp - rem);
    enemy.hitFlash = 0.25;
  }
  const color = ELEMENTS[element]?.color ?? '#ff6b6b';
  spawnFx(combat, 'text', { enemy, text: `-${amount}`, color });
  spawnFx(combat, 'burst', { enemy, color });
}

export function endPlayerTurn(run, combat, audio = null) {
  if (combat.phase !== 'PLAYER') return;
  combat.selectedCardUid = null;

  // End-of-turn powers
  if (combat.player.powers.turnBlock > 0) {
    combat.player.block += combat.player.powers.turnBlock;
  }

  // Discard remaining hand
  while (combat.hand.length > 0) {
    combat.discardPile.push(combat.hand.pop());
  }

  combat.phase = 'ENEMY';
  resolveEnemyTurns(run, combat, audio);
}

function resolveEnemyTurns(run, combat, audio) {
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;

    // Burn tick
    if (enemy.burn > 0) {
      const burnDmg = enemy.burn;
      enemy.hp = Math.max(0, enemy.hp - burnDmg);
      enemy.hitFlash = 0.2;
      spawnFx(combat, 'text', { enemy, text: `-${burnDmg} Burn`, color: '#ff6b4a' });
      enemy.burn = Math.max(0, enemy.burn - 2);
      if (enemy.hp <= 0) continue;
    }

    // Enemy block resets at start of its turn
    enemy.block = 0;

    const intent = enemy.intent;
    if (intent.type === 'attack' || intent.type === 'multi_attack' || intent.type === 'attack_defend') {
      const hits = intent.hits ?? 1;
      for (let h = 0; h < hits; h++) {
        const raw = computeEnemyIntentDamage(combat, enemy, intent.value);
        let rem = raw;
        if (combat.player.block > 0) {
          const absorbed = Math.min(combat.player.block, rem);
          combat.player.block -= absorbed;
          rem -= absorbed;
        }
        if (rem > 0) {
          run.hp = Math.max(0, run.hp - rem);
          combat.player.hitFlash = 0.25;
          spawnFx(combat, 'text', { side: 'player', text: `-${rem}`, color: '#ef4444' });
          audio?.play('hurt');
        } else {
          spawnFx(combat, 'text', { side: 'player', text: 'Blocked!', color: '#38bdf8' });
          audio?.play('block');
        }
        if (combat.player.thorns > 0) {
          applyDamageToEnemy(combat, enemy, combat.player.thorns, false, 'FROST');
        }
        if (run.hp <= 0) break;
      }
      if (intent.block) {
        enemy.block += intent.block;
        spawnFx(combat, 'text', { enemy, text: `+${intent.block} Block`, color: '#38bdf8' });
      }
    } else if (intent.type === 'defend') {
      enemy.block += intent.block;
      spawnFx(combat, 'text', { enemy, text: `+${intent.block} Block`, color: '#38bdf8' });
    } else if (intent.type === 'buff') {
      if (intent.strength) {
        enemy.strength += intent.strength;
        spawnFx(combat, 'text', { enemy, text: `+${intent.strength} Str`, color: '#fbbf24' });
      }
    } else if (intent.type === 'debuff') {
      if (intent.weak) {
        combat.player.weak += intent.weak;
        spawnFx(combat, 'text', { side: 'player', text: `+${intent.weak} Weak`, color: '#c084fc' });
      }
      if (intent.vulnerable) {
        combat.player.vulnerable += intent.vulnerable;
        spawnFx(combat, 'text', { side: 'player', text: `+${intent.vulnerable} Vuln`, color: '#f042ff' });
      }
    }

    if (run.hp <= 0) break;

    // Tick enemy statuses & advance intent
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.vulnerable > 0) enemy.vulnerable--;
    enemy.turnIndex = (enemy.turnIndex + 1) % enemy.pattern.length;
    enemy.intent = { ...enemy.pattern[enemy.turnIndex] };
  }

  if (checkCombatOutcome(run, combat, audio)) return;

  // Start next player turn
  combat.turn += 1;
  combat.player.block = 0;
  if (combat.player.weak > 0) combat.player.weak--;
  if (combat.player.vulnerable > 0) combat.player.vulnerable--;
  combat.energy = combat.maxEnergy;
  combat.cardsPlayedThisTurn = 0;
  combat.phase = 'PLAYER';
  drawCards(combat, 5);
}

function checkCombatOutcome(run, combat, audio) {
  if (run.hp <= 0) {
    combat.phase = 'DEFEAT';
    return true;
  }
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.phase = 'VICTORY';
    if (hasRelic(run, 'runic_siphon')) {
      run.hp = Math.min(run.maxHp, run.hp + 5);
    }
    audio?.play('victory');
    return true;
  }
  return false;
}

export function spawnFx(combat, kind, payload) {
  combat.fx.push({
    kind,
    ...payload,
    age: 0,
    ttl: kind === 'banner' ? 1.4 : kind === 'burst' ? 0.45 : 1.0,
  });
}
