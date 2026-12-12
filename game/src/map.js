// Branching 13-layer dungeon map generator ending at the Boss room.
import { randInt } from './rng.js';

export const NODE_TYPES = {
  BATTLE: { id: 'BATTLE', label: 'Battle', symbol: '⚔', color: '#94a3b8' },
  ELITE: { id: 'ELITE', label: 'Elite', symbol: '☠', color: '#f042ff' },
  REST: { id: 'REST', label: 'Rest', symbol: '🔥', color: '#34d399' },
  SHOP: { id: 'SHOP', label: 'Shop', symbol: '◈', color: '#fbbf24' },
  EVENT: { id: 'EVENT', label: 'Event', symbol: '?', color: '#22e6ff' },
  BOSS: { id: 'BOSS', label: 'Boss', symbol: '♛', color: '#ef4444' },
};

export function generateMap(rng) {
  const layers = 12; // 0..11, plus layer 12 = BOSS
  const grid = [];

  for (let row = 0; row < layers; row++) {
    const count = row === 0 ? 3 : row === layers - 1 ? 3 : randInt(rng, 2, 4);
    const nodes = [];
    for (let col = 0; col < count; col++) {
      let type = 'BATTLE';
      if (row === 0) {
        type = 'BATTLE';
      } else if (row === 5) {
        type = col % 2 === 0 ? 'ELITE' : 'REST';
      } else if (row === 8) {
        type = col === 0 ? 'SHOP' : col === 1 ? 'REST' : 'EVENT';
      } else if (row === layers - 1) {
        type = 'REST';
      } else {
        const roll = rng();
        if (roll < 0.48) type = 'BATTLE';
        else if (roll < 0.65) type = 'EVENT';
        else if (roll < 0.78) type = 'SHOP';
        else if (roll < 0.90) type = 'REST';
        else type = 'ELITE';
      }
      nodes.push({
        id: `n_${row}_${col}`,
        row,
        col,
        xNorm: count === 1 ? 0.5 : (col + 0.5) / count,
        type,
        next: [],
        visited: false,
      });
    }
    grid.push(nodes);
  }

  // Boss node at row 12
  const bossNode = {
    id: 'n_12_0',
    row: layers,
    col: 0,
    xNorm: 0.5,
    type: 'BOSS',
    next: [],
    visited: false,
  };
  grid.push([bossNode]);

  // Connect every node to 1-2 nearest nodes in the next row, ensuring every node has >=1 incoming edge
  for (let row = 0; row < layers; row++) {
    const cur = grid[row];
    const nxt = grid[row + 1];
    const incoming = new Set();

    for (let i = 0; i < cur.length; i++) {
      const node = cur[i];
      if (row === layers - 1) {
        node.next.push(bossNode.id);
        incoming.add(bossNode.id);
        continue;
      }
      const sorted = nxt
        .map((t, idx) => ({ idx, id: t.id, dist: Math.abs(t.xNorm - node.xNorm) }))
        .sort((a, b) => a.dist - b.dist);

      node.next.push(sorted[0].id);
      incoming.add(sorted[0].id);

      if (sorted.length > 1 && rng() < 0.45) {
        node.next.push(sorted[1].id);
        incoming.add(sorted[1].id);
      }
    }

    // Guarantee every node in nxt is reachable
    for (const target of nxt) {
      if (!incoming.has(target.id)) {
        const nearest = cur
          .map((s) => ({ s, dist: Math.abs(s.xNorm - target.xNorm) }))
          .sort((a, b) => a.dist - b.dist)[0].s;
        if (!nearest.next.includes(target.id)) nearest.next.push(target.id);
      }
    }
  }

  return {
    layers: layers + 1,
    grid,
    currentNodeId: null,
  };
}

export function getReachableNodeIds(map) {
  if (!map.currentNodeId) {
    return map.grid[0].map((n) => n.id);
  }
  for (const row of map.grid) {
    const found = row.find((n) => n.id === map.currentNodeId);
    if (found) return found.next;
  }
  return [];
}

export function findMapNode(map, id) {
  for (const row of map.grid) {
    const found = row.find((n) => n.id === id);
    if (found) return found;
  }
  return null;
}
