// RUNEFALL main loop, state orchestration, keyboard + mouse input, and deterministic shot support.
import { createRng, pick, randInt, shuffle } from './rng.js';
import { createStarterDeck, getRewardPool, makeCard } from './cards.js';
import { RELIC_POOL } from './relics.js';
import { pickEncounter } from './enemies.js';
import { EVENT_POOL } from './events.js';
import { findMapNode, generateMap } from './map.js';
import { createCombatState, endPlayerTurn, playCard } from './combat.js';
import { createAudio } from './audio.js';
import { createShards } from './art.js';
import { createUiState, renderGame } from './ui.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const initialSeed = Number(params.get('seed')) || 20261212;
const shotMode = params.get('shot');

const audio = createAudio();
const ui = createUiState();

const state = {
  screen: 'TITLE',
  seed: initialSeed,
  rng: createRng(initialSeed),
  shards: createShards(createRng(initialSeed + 7), 30),
  run: null,
  combat: null,
  reward: null,
  shop: null,
  event: null,
  eventResult: null,
  modal: null,
  targetEnemyIdx: 0,
  audio,
};

function announce(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function createNewRun(seed = state.seed) {
  const rng = createRng(seed);
  state.seed = seed;
  state.rng = rng;
  const starterRelic = { ...pick(rng, RELIC_POOL.slice(0, 8)) };
  state.run = {
    hp: 76,
    maxHp: 76,
    gold: 110,
    floor: 0,
    deck: createStarterDeck(),
    relics: [starterRelic],
    map: generateMap(rng),
    victory: false,
  };
  state.combat = null;
  state.reward = null;
  state.shop = null;
  state.event = null;
  state.eventResult = null;
  state.modal = null;
}

const actions = {
  startNewRun(seedOffset = 0) {
    audio.play('click');
    const nextSeed = state.run ? state.seed + 1 + seedOffset : state.seed;
    createNewRun(nextSeed);
    state.screen = 'MAP';
    announce('New run started. Choose your first room on the map.');
  },

  enterMapNode(nodeId) {
    const node = findMapNode(state.run.map, nodeId);
    if (!node) return;
    audio.play('click');
    node.visited = true;
    state.run.map.currentNodeId = nodeId;
    state.run.floor = node.row + 1;
    state.currentNodeType = node.type;

    if (node.type === 'BATTLE' || node.type === 'ELITE' || node.type === 'BOSS') {
      const enemies = pickEncounter(state.rng, state.run.floor, node.type);
      state.combat = createCombatState(state.run, enemies, createRng(state.seed + state.run.floor * 31));
      state.targetEnemyIdx = 0;
      state.screen = 'COMBAT';
      announce(`Entered ${node.type} combat on floor ${state.run.floor}.`);
    } else if (node.type === 'SHOP') {
      openShop();
    } else if (node.type === 'REST') {
      state.screen = 'REST';
      announce('Entered Sanctuary. Rest or upgrade a card.');
    } else if (node.type === 'EVENT') {
      state.event = pick(state.rng, EVENT_POOL);
      state.eventResult = null;
      state.screen = 'EVENT';
      announce(`Event: ${state.event.title}`);
    }
  },

  playCard(cardUid, enemyIdx) {
    if (!state.combat) return;
    const ok = playCard(state.run, state.combat, cardUid, enemyIdx, audio);
    if (!ok) return;

    // Retarget if current target died
    if (state.combat.enemies[state.targetEnemyIdx]?.hp <= 0) {
      const nextAlive = state.combat.enemies.findIndex((e) => e.hp > 0);
      state.targetEnemyIdx = nextAlive === -1 ? 0 : nextAlive;
    }

    if (state.combat.phase === 'VICTORY') {
      if (state.currentNodeType === 'BOSS') {
        state.run.victory = true;
        state.screen = 'END';
        announce('Victory! You defeated The Sky-Shatterer!');
      } else {
        openReward();
      }
    } else if (state.combat.phase === 'DEFEAT') {
      state.run.victory = false;
      state.screen = 'END';
      announce('Defeat. Your rune shattered.');
    }
  },

  endTurn() {
    if (!state.combat) return;
    audio.play('click');
    endPlayerTurn(state.run, state.combat, audio);
    if (state.combat.phase === 'VICTORY') {
      if (state.currentNodeType === 'BOSS') {
        state.run.victory = true;
        state.screen = 'END';
      } else {
        openReward();
      }
    } else if (state.combat.phase === 'DEFEAT') {
      state.run.victory = false;
      state.screen = 'END';
    }
  },

  pickRewardCard(idx) {
    if (!state.reward || !state.reward.cards[idx]) return;
    audio.play('coin');
    state.run.deck.push(state.reward.cards[idx]);
    state.reward.cards = [];
    announce('Card added to deck.');
  },

  finishReward() {
    audio.play('click');
    state.reward = null;
    state.screen = 'MAP';
  },

  buyShopCard(idx) {
    const item = state.shop?.cards[idx];
    if (!item || item.sold || state.run.gold < item.price) return;
    state.run.gold -= item.price;
    item.sold = true;
    state.run.deck.push(item.card);
    audio.play('coin');
  },

  buyShopRelic(idx) {
    const item = state.shop?.relics[idx];
    if (!item || item.sold || state.run.gold < item.price) return;
    state.run.gold -= item.price;
    item.sold = true;
    gainRelic(item.relic);
    audio.play('coin');
  },

  openShopRemove() {
    if (!state.shop || state.shop.removed || state.run.gold < state.shop.removePrice) return;
    audio.play('click');
    state.modal = {
      mode: 'REMOVE',
      title: `Select a Card to Purge (${state.shop.removePrice}g)`,
      cards: state.run.deck,
      onPick: (card) => {
        state.run.gold -= state.shop.removePrice;
        state.shop.removed = true;
        state.run.deck = state.run.deck.filter((c) => c.uid !== card.uid);
        state.modal = null;
        audio.play('void');
      },
    };
  },

  restHeal(amt) {
    audio.play('charge');
    state.run.hp = Math.min(state.run.maxHp, state.run.hp + amt);
    state.screen = 'MAP';
  },

  openRestUpgrade() {
    audio.play('click');
    state.modal = {
      mode: 'UPGRADE',
      title: 'Choose a Card to Temper (Upgrade)',
      cards: state.run.deck,
      onPick: (card) => {
        const idx = state.run.deck.findIndex((c) => c.uid === card.uid);
        if (idx !== -1) {
          state.run.deck[idx] = makeCard(card.id, true);
        }
        state.modal = null;
        audio.play('charge');
        state.screen = 'MAP';
      },
    };
  },

  resolveEventChoice(idx) {
    const ch = state.event?.choices[idx];
    if (!ch) return;
    audio.play('click');
    if (ch.action === 'heal') {
      state.run.hp = Math.min(state.run.maxHp, state.run.hp + ch.heal);
      state.eventResult = `Healed ${ch.heal} HP.`;
    } else if (ch.action === 'gold') {
      state.run.gold += ch.gold;
      state.eventResult = `Gained ${ch.gold} Gold.`;
    } else if (ch.action === 'gold_for_hp') {
      state.run.gold += ch.gold;
      state.run.hp = Math.max(1, state.run.hp - ch.hpLoss);
      state.eventResult = `Gained ${ch.gold} Gold, lost ${ch.hpLoss} HP.`;
    } else if (ch.action === 'maxhp') {
      state.run.maxHp += ch.maxHp;
      state.run.hp += ch.maxHp;
      state.eventResult = `Gained +${ch.maxHp} Max HP!`;
    } else if (ch.action === 'rare_card_for_hp') {
      const rares = getRewardPool().filter((c) => c.rarity === 'Rare');
      const card = makeCard(pick(state.rng, rares).id);
      state.run.deck.push(card);
      state.run.hp = Math.max(1, state.run.hp - ch.hpLoss);
      state.eventResult = `Added Rare Card: ${card.name}!`;
    } else if (ch.action === 'relic_for_maxhp') {
      const avail = RELIC_POOL.filter((r) => !state.run.relics.some((owned) => owned.id === r.id));
      if (avail.length > 0) {
        const rel = { ...pick(state.rng, avail) };
        gainRelic(rel);
        state.run.maxHp = Math.max(20, state.run.maxHp - ch.maxHpLoss);
        state.run.hp = Math.min(state.run.hp, state.run.maxHp);
        state.eventResult = `Obtained Relic: ${rel.name}!`;
      } else {
        state.eventResult = 'No new relics remained.';
      }
    } else if (ch.action === 'upgrade_card') {
      state.modal = {
        mode: 'UPGRADE',
        title: 'Choose a Card to Upgrade',
        cards: state.run.deck,
        onPick: (card) => {
          const cIdx = state.run.deck.findIndex((c) => c.uid === card.uid);
          if (cIdx !== -1) state.run.deck[cIdx] = makeCard(card.id, true);
          state.modal = null;
          state.eventResult = `Upgraded ${card.name}+!`;
        },
      };
    } else if (ch.action === 'remove_card' || ch.action === 'remove_card_hp') {
      state.modal = {
        mode: 'REMOVE',
        title: 'Choose a Card to Remove',
        cards: state.run.deck,
        onPick: (card) => {
          if (ch.goldCost) state.run.gold -= ch.goldCost;
          if (ch.hpLoss) state.run.hp = Math.max(1, state.run.hp - ch.hpLoss);
          state.run.deck = state.run.deck.filter((c) => c.uid !== card.uid);
          state.modal = null;
          state.eventResult = `Removed ${card.name}.`;
        },
      };
    }
  },

  openDeckModal(kind) {
    audio.play('click');
    let cards = state.run.deck;
    let title = `Full Deck (${cards.length} Cards)`;
    if (kind === 'DRAW' && state.combat) {
      cards = state.combat.drawPile;
      title = `Draw Pile (${cards.length} Cards)`;
    } else if (kind === 'DISCARD' && state.combat) {
      cards = state.combat.discardPile;
      title = `Discard Pile (${cards.length} Cards)`;
    } else if (kind === 'EXHAUST' && state.combat) {
      cards = state.combat.exhaustPile;
      title = `Exhaust Pile (${cards.length} Cards)`;
    }
    state.modal = { mode: 'VIEW', title, cards };
  },

  onModalCardPick(card) {
    if (state.modal?.onPick) state.modal.onPick(card);
  },

  closeModal() {
    state.modal = null;
  },

  returnToMap() {
    audio.play('click');
    state.shop = null;
    state.event = null;
    state.eventResult = null;
    state.screen = 'MAP';
  },
};

function gainRelic(relic) {
  state.run.relics.push(relic);
  if (relic.id === 'shattered_crown') {
    state.run.maxHp += 15;
    state.run.hp += 15;
    state.run.gold += 25;
  }
}

function openReward() {
  const isElite = state.currentNodeType === 'ELITE';
  const goldEarned = randInt(state.rng, isElite ? 32 : 16, isElite ? 45 : 26);
  state.run.gold += goldEarned;

  let relic = null;
  if (isElite) {
    const avail = RELIC_POOL.filter((r) => !state.run.relics.some((owned) => owned.id === r.id));
    if (avail.length > 0) {
      relic = { ...pick(state.rng, avail) };
      gainRelic(relic);
    }
  }

  const pool = shuffle(state.rng, getRewardPool());
  const cards = pool.slice(0, 3).map((c) => makeCard(c.id, false));
  state.reward = { goldEarned, relic, cards };
  state.screen = 'REWARD';
  announce('Combat won! Choose a card reward.');
}

function openShop() {
  const pool = shuffle(state.rng, getRewardPool());
  const cards = pool.slice(0, 3).map((def) => {
    const price = def.rarity === 'Rare' ? 110 : def.rarity === 'Uncommon' ? 75 : 50;
    return { card: makeCard(def.id, false), price, sold: false };
  });
  const availRelics = shuffle(
    state.rng,
    RELIC_POOL.filter((r) => !state.run.relics.some((owned) => owned.id === r.id)),
  );
  const relics = availRelics.slice(0, 2).map((r) => ({
    relic: { ...r },
    price: 120,
    sold: false,
  }));
  state.shop = { cards, relics, removePrice: 50, removed: false };
  state.screen = 'SHOP';
  announce('Entered Runesmith Merchant.');
}

// --- Deterministic ?shot= setup for verification & screenshots ---
function applyShotQuery() {
  if (!shotMode) return;
  if (shotMode === 'title') {
    state.screen = 'TITLE';
    return;
  }
  createNewRun(initialSeed);
  if (shotMode === 'map') {
    // Advance 3 floors so map shows visited + current + branching road ahead
    const n0 = state.run.map.grid[0][1];
    n0.visited = true;
    const n1 = findMapNode(state.run.map, n0.next[0]);
    if (n1) n1.visited = true;
    const n2 = n1 ? findMapNode(state.run.map, n1.next[0]) : null;
    if (n2) {
      n2.visited = true;
      state.run.map.currentNodeId = n2.id;
      state.run.floor = 3;
    }
    state.screen = 'MAP';
  } else if (shotMode === 'combat') {
    state.run.floor = 4;
    state.run.hp = 64;
    state.run.relics.push({ ...RELIC_POOL[1] });
    const enemies = pickEncounter(state.rng, 4, 'BATTLE');
    const combat = createCombatState(state.run, enemies, createRng(initialSeed + 99));
    // Set up an active EMBER CHARGE state with matching Ember card in hand so CHARGE shines!
    combat.charge.lastElement = 'EMBER';
    combat.charge.streak = 2;
    combat.charge.chargedElement = 'EMBER';
    combat.player.block = 8;
    combat.hand = [
      makeCard('sunshard_nova'),
      makeCard('frost_ward', true),
      makeCard('storm_bolt'),
      makeCard('void_lash'),
      makeCard('cinder_cleave'),
    ];
    combat.discardPile = [makeCard('ember_spark'), makeCard('ember_spark'), makeCard('iron_strike')];
    combat.exhaustPile = [makeCard('kindling_rite')];
    state.combat = combat;
    state.screen = 'COMBAT';
  } else if (shotMode === 'reward') {
    state.run.floor = 4;
    state.currentNodeType = 'ELITE';
    openReward();
  } else if (shotMode === 'shop') {
    state.run.floor = 5;
    state.run.gold = 185;
    openShop();
  } else if (shotMode === 'rest') {
    state.run.floor = 6;
    state.run.hp = 48;
    state.screen = 'REST';
  }
}

// --- Input handling ---
function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return { x: clientX - rect.left, y: clientY - rect.top };
}

function findTopHit(x, y) {
  for (let i = ui.hits.length - 1; i >= 0; i--) {
    const h = ui.hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

canvas.addEventListener('mousemove', (e) => {
  const pt = toLogical(e.clientX, e.clientY);
  ui.mouseX = pt.x;
  ui.mouseY = pt.y;
  const hit = findTopHit(pt.x, pt.y);
  ui.hoverId = hit ? hit.id : null;
  canvas.style.cursor = hit && hit.onClick ? 'pointer' : 'default';
});

canvas.addEventListener('click', (e) => {
  const pt = toLogical(e.clientX, e.clientY);
  const hit = findTopHit(pt.x, pt.y);
  if (hit && hit.onClick) hit.onClick();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') {
    audio.toggleMute();
    return;
  }
  if (e.key === 'Escape') {
    if (state.modal) actions.closeModal();
    else if (state.combat) state.combat.selectedCardUid = null;
    return;
  }
  if (state.modal) return;

  if (state.screen === 'TITLE' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    actions.startNewRun();
    return;
  }
  if ((e.key === 'd' || e.key === 'D') && state.run) {
    actions.openDeckModal('FULL');
    return;
  }
  if (state.screen === 'COMBAT' && state.combat) {
    if (e.key === ' ' || e.key === 'e' || e.key === 'E') {
      e.preventDefault();
      actions.endTurn();
      return;
    }
    const num = Number(e.key);
    if (num >= 1 && num <= 9 && state.combat.hand[num - 1]) {
      actions.playCard(state.combat.hand[num - 1].uid, state.targetEnemyIdx);
    }
  } else if (state.screen === 'REWARD' && state.reward) {
    const num = Number(e.key);
    if (num >= 1 && num <= 3 && state.reward.cards[num - 1]) {
      actions.pickRewardCard(num - 1);
    }
  }
});

// --- Resize & Animation Loop ---
let viewW = 1280;
let viewH = 720;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  canvas.width = Math.floor(viewW * dpr);
  canvas.height = Math.floor(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resize);
resize();
applyShotQuery();

let lastTs = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  const time = now / 1000;

  if (state.combat) {
    if (state.combat.player.hitFlash > 0) state.combat.player.hitFlash = Math.max(0, state.combat.player.hitFlash - dt);
    for (const en of state.combat.enemies) {
      if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
    }
    for (let i = state.combat.fx.length - 1; i >= 0; i--) {
      state.combat.fx[i].age += dt;
      if (state.combat.fx[i].age >= state.combat.fx[i].ttl) state.combat.fx.splice(i, 1);
    }
  }

  renderGame(ctx, viewW, viewH, state, ui, time, actions);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
