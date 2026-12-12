// Original Runesmith Relics with passive combat and run hooks.

export const RELIC_POOL = [
  {
    id: 'fractured_astrolabe',
    name: 'Fractured Astrolabe',
    color: '#22e6ff',
    symbol: '◎',
    desc: 'Start each combat with +1 Energy on Turn 1.',
  },
  {
    id: 'ember_crucible',
    name: 'Ember Crucible',
    color: '#ff6b4a',
    symbol: '▲',
    desc: 'Whenever you trigger Ember Charge, deal 4 dmg to ALL enemies.',
  },
  {
    id: 'frostglass_lens',
    name: 'Frostglass Lens',
    color: '#22e6ff',
    symbol: '◆',
    desc: 'Start each combat with 6 Block.',
  },
  {
    id: 'stormcoil_ring',
    name: 'Stormcoil Ring',
    color: '#c084fc',
    symbol: '⚡',
    desc: 'Whenever you trigger Storm Charge, gain +1 Energy.',
  },
  {
    id: 'void_pendulum',
    name: 'Void Pendulum',
    color: '#f042ff',
    symbol: '✦',
    desc: 'Whenever you trigger Void Charge, heal 3 HP.',
  },
  {
    id: 'anvil_shard',
    name: 'Anvil Shard',
    color: '#94a3b8',
    symbol: '⚒',
    desc: 'Start each combat with +1 Strength.',
  },
  {
    id: 'runic_siphon',
    name: 'Runic Siphon',
    color: '#34d399',
    symbol: '◈',
    desc: 'Heal 5 HP after winning any combat.',
  },
  {
    id: 'cinder_totem',
    name: 'Cinder Totem',
    color: '#fbbf24',
    symbol: '☀',
    desc: 'Draw 1 extra card on Turn 1 of each combat.',
  },
  {
    id: 'aether_vial',
    name: 'Aether Vial',
    color: '#38bdf8',
    symbol: '⚗',
    desc: 'Start each combat with +1 Dexterity.',
  },
  {
    id: 'shattered_crown',
    name: 'Shattered Crown',
    color: '#f472b6',
    symbol: '♛',
    desc: 'Gain +15 Max HP and +25 Gold when picked up.',
  },
];

export function getRelic(id) {
  return RELIC_POOL.find((r) => r.id === id);
}
