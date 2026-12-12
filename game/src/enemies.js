// Original RUNEFALL enemies (Normal, Elite, and Boss) with deterministic intent patterns.

export const ENEMY_DEFS = {
  cinder_mite: {
    id: 'cinder_mite',
    name: 'Cinder Mite',
    maxHp: 28,
    shape: 'mite',
    color: '#ff6b4a',
    accent: '#fbbf24',
    pattern: [
      { type: 'attack', value: 7, label: 'Scorch Bite' },
      { type: 'attack_defend', value: 5, block: 5, label: 'Shell Flare' },
      { type: 'buff', strength: 2, label: 'Stoke' },
    ],
  },
  rime_stalker: {
    id: 'rime_stalker',
    name: 'Rime Stalker',
    maxHp: 34,
    shape: 'stalker',
    color: '#22e6ff',
    accent: '#e0f2fe',
    pattern: [
      { type: 'defend', block: 8, label: 'Glaze Armor' },
      { type: 'attack', value: 9, label: 'Ice Talon' },
      { type: 'debuff', weak: 2, label: 'Frost Gaze' },
    ],
  },
  slate_golem: {
    id: 'slate_golem',
    name: 'Slate Golem',
    maxHp: 46,
    shape: 'golem',
    color: '#64748b',
    accent: '#22e6ff',
    pattern: [
      { type: 'defend', block: 10, label: 'Runic Bulwark' },
      { type: 'attack', value: 12, label: 'Basalt Slam' },
      { type: 'attack', value: 10, label: 'Crag Fist' },
    ],
  },
  void_wisp: {
    id: 'void_wisp',
    name: 'Void Wisp',
    maxHp: 26,
    shape: 'wisp',
    color: '#f042ff',
    accent: '#c084fc',
    pattern: [
      { type: 'debuff', vulnerable: 2, label: 'Rift Hex' },
      { type: 'multi_attack', value: 4, hits: 2, label: 'Null Bolts' },
      { type: 'attack', value: 8, label: 'Abyssal Pulse' },
    ],
  },
  stormweaver: {
    id: 'stormweaver',
    name: 'Stormweaver Acolyte',
    maxHp: 38,
    shape: 'acolyte',
    color: '#a855f7',
    accent: '#22e6ff',
    pattern: [
      { type: 'multi_attack', value: 4, hits: 3, label: 'Arc Barrage' },
      { type: 'buff', strength: 2, label: 'Gather Charge' },
      { type: 'attack_defend', value: 7, block: 7, label: 'Tempest Ward' },
    ],
  },
  ashen_sentinel: {
    id: 'ashen_sentinel',
    name: 'Ashen Sentinel',
    maxHp: 56,
    shape: 'sentinel',
    color: '#f97316',
    accent: '#f042ff',
    pattern: [
      { type: 'attack', value: 14, label: 'Halberd Cleave' },
      { type: 'defend', block: 12, label: 'Ash Phalanx' },
      { type: 'multi_attack', value: 6, hits: 2, label: 'Twin Sweep' },
    ],
  },
  glacier_hound: {
    id: 'glacier_hound',
    name: 'Glacier Hound',
    maxHp: 44,
    shape: 'hound',
    color: '#38bdf8',
    accent: '#818cf8',
    pattern: [
      { type: 'attack', value: 11, label: 'Frost Fang' },
      { type: 'debuff', weak: 2, vulnerable: 1, label: 'Howl of Rime' },
      { type: 'attack_defend', value: 8, block: 8, label: 'Sleet Pounce' },
    ],
  },
  obsidian_colossus: {
    id: 'obsidian_colossus',
    name: 'Obsidian Colossus',
    elite: true,
    maxHp: 88,
    shape: 'colossus',
    color: '#475569',
    accent: '#f042ff',
    pattern: [
      { type: 'attack_defend', value: 12, block: 12, label: 'Monolith Guard' },
      { type: 'attack', value: 20, label: 'Tectonic Crush' },
      { type: 'buff', strength: 3, label: 'Core Ignition' },
      { type: 'multi_attack', value: 8, hits: 2, label: 'Shatter Tremor' },
    ],
  },
  tempest_herald: {
    id: 'tempest_herald',
    name: 'Tempest Herald',
    elite: true,
    maxHp: 78,
    shape: 'herald',
    color: '#8b5cf6',
    accent: '#22e6ff',
    pattern: [
      { type: 'multi_attack', value: 5, hits: 3, label: 'Skyfall Volleys' },
      { type: 'debuff', vulnerable: 2, weak: 2, label: 'Static Maelstrom' },
      { type: 'attack', value: 18, label: 'Fulmination' },
    ],
  },
  sky_shatterer: {
    id: 'sky_shatterer',
    name: 'The Sky-Shatterer',
    boss: true,
    maxHp: 145,
    shape: 'boss',
    color: '#6366f1',
    accent: '#f042ff',
    pattern: [
      { type: 'attack_defend', value: 14, block: 14, label: 'Firmament Aegis' },
      { type: 'multi_attack', value: 6, hits: 3, label: 'Meteor Shards' },
      { type: 'debuff', vulnerable: 2, weak: 2, label: 'Cracked Sky Curse' },
      { type: 'attack', value: 24, label: 'Judgment of Runefall' },
      { type: 'buff', strength: 3, label: 'Ascendant Surge' },
    ],
  },
};

export function spawnEnemy(id, floorScale = 0) {
  const def = ENEMY_DEFS[id];
  if (!def) throw new Error(`Unknown enemy: ${id}`);
  const hp = Math.round(def.maxHp + floorScale * (def.boss ? 0 : 2));
  return {
    id: def.id,
    name: def.name,
    shape: def.shape,
    color: def.color,
    accent: def.accent,
    elite: Boolean(def.elite),
    boss: Boolean(def.boss),
    hp,
    maxHp: hp,
    block: 0,
    strength: 0,
    weak: 0,
    vulnerable: 0,
    burn: 0,
    turnIndex: 0,
    pattern: def.pattern,
    intent: { ...def.pattern[0] },
    hitFlash: 0,
  };
}

export function pickEncounter(rng, floor, kind) {
  if (kind === 'BOSS') return [spawnEnemy('sky_shatterer', 0)];
  if (kind === 'ELITE') {
    const elites = [
      ['obsidian_colossus'],
      ['tempest_herald'],
      ['ashen_sentinel', 'void_wisp'],
    ];
    const chosen = elites[Math.floor(rng() * elites.length)];
    return chosen.map((id) => spawnEnemy(id, Math.floor(floor / 2)));
  }
  const early = [
    ['cinder_mite', 'void_wisp'],
    ['rime_stalker'],
    ['slate_golem'],
    ['cinder_mite', 'rime_stalker'],
    ['stormweaver'],
  ];
  const mid = [
    ['ashen_sentinel'],
    ['glacier_hound', 'void_wisp'],
    ['stormweaver', 'cinder_mite'],
    ['slate_golem', 'void_wisp'],
    ['glacier_hound', 'rime_stalker'],
  ];
  const pool = floor <= 4 ? early : mid;
  const chosen = pool[Math.floor(rng() * pool.length)];
  return chosen.map((id) => spawnEnemy(id, Math.floor(floor / 3)));
}
