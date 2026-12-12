// Original RUNEFALL slate/indigo + cyan-magenta rune palette and element styling.

export const PALETTE = {
  bgDeep: '#0b0e17',
  bgSlate: '#131826',
  bgPanel: '#1a2236',
  bgPanelAlt: '#222c45',
  border: '#334166',
  borderBright: '#52679e',
  text: '#edf2ff',
  textDim: '#9aa8cc',
  textMuted: '#637196',
  cyan: '#22e6ff',
  magenta: '#f042ff',
  gold: '#fbbf24',
  hp: '#ef4444',
  hpBright: '#ff6b6b',
  block: '#38bdf8',
  heal: '#34d399',
  energy: '#22e6ff',
  danger: '#fb7185',
};

export const ELEMENTS = {
  EMBER: {
    id: 'EMBER',
    name: 'Ember',
    color: '#ff6b4a',
    glow: 'rgba(255, 107, 74, 0.45)',
    bg: '#2c1718',
    symbol: '▲',
  },
  FROST: {
    id: 'FROST',
    name: 'Frost',
    color: '#22e6ff',
    glow: 'rgba(34, 230, 255, 0.45)',
    bg: '#112636',
    symbol: '◆',
  },
  STORM: {
    id: 'STORM',
    name: 'Storm',
    color: '#c084fc',
    glow: 'rgba(192, 132, 252, 0.45)',
    bg: '#241838',
    symbol: '⚡',
  },
  VOID: {
    id: 'VOID',
    name: 'Void',
    color: '#f042ff',
    glow: 'rgba(240, 66, 255, 0.45)',
    bg: '#2a1333',
    symbol: '✦',
  },
  NEUTRAL: {
    id: 'NEUTRAL',
    name: 'Iron',
    color: '#94a3b8',
    glow: 'rgba(148, 163, 184, 0.3)',
    bg: '#1c2436',
    symbol: '●',
  },
};

export const FONT = {
  display: '700 28px "Segoe UI", system-ui, -apple-system, sans-serif',
  title: '700 20px "Segoe UI", system-ui, -apple-system, sans-serif',
  body: '500 14px "Segoe UI", system-ui, -apple-system, sans-serif',
  small: '600 12px "Segoe UI", system-ui, -apple-system, sans-serif',
  mono: '700 14px ui-monospace, "Cascadia Code", monospace',
};
