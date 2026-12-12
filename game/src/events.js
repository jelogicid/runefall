// Narrative Runesmith Rift Events with meaningful risk/reward choices.

export const EVENT_POOL = [
  {
    id: 'cracked_obelisk',
    title: 'The Cracked Obelisk',
    desc: 'A humming slate monolith leaks cyan-magenta rune dust from a fresh sky-fracture. Its core pulses in rhythm with your forge.',
    choices: [
      {
        label: 'Attune to the Core (Upgrade a chosen card)',
        action: 'upgrade_card',
      },
      {
        label: 'Harvest Rune Shards (+55 Gold, take 6 dmg)',
        action: 'gold_for_hp',
        gold: 55,
        hpLoss: 6,
      },
      {
        label: 'Rest beside the warmth (Heal 14 HP)',
        action: 'heal',
        heal: 14,
      },
    ],
  },
  {
    id: 'wandering_smith',
    title: 'Hollow Runesmith',
    desc: 'An echo of an ancient smith tends a cold anvil. They offer to temper your deck—for a price in blood or coin.',
    choices: [
      {
        label: 'Purge a flaw (Remove a card, -35 Gold)',
        action: 'remove_card',
        goldCost: 35,
      },
      {
        label: 'Accept a Forgotten Relic (Gain Relic, lose 10 Max HP)',
        action: 'relic_for_maxhp',
        maxHpLoss: 10,
      },
      {
        label: 'Share embers and move on (+20 Gold)',
        action: 'gold',
        gold: 20,
      },
    ],
  },
  {
    id: 'storm_cistern',
    title: 'Storm-Charged Cistern',
    desc: 'Liquid lightning pools in a sunken basin. Drinking restores vigor; dipping a rune-blade infuses it with rare power.',
    choices: [
      {
        label: 'Drink the charged water (Heal 20 HP)',
        action: 'heal',
        heal: 20,
      },
      {
        label: 'Draw a Rare Rune Card (+1 Rare Card, take 8 dmg)',
        action: 'rare_card_for_hp',
        hpLoss: 8,
      },
      {
        label: 'Leave untouched (+15 Gold)',
        action: 'gold',
        gold: 15,
      },
    ],
  },
  {
    id: 'void_altar',
    title: 'Altar of the Null',
    desc: 'A floating slab of obsidian offers to erase any memory from your deck, or grant forbidden vitality.',
    choices: [
      {
        label: 'Sacrifice 8 HP: Remove any card from your deck',
        action: 'remove_card_hp',
        hpLoss: 8,
      },
      {
        label: 'Claim +10 Max HP and Heal 10 HP',
        action: 'maxhp',
        maxHp: 10,
      },
    ],
  },
];
