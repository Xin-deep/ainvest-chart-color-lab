// Split-tree layout for the Terminal desk. A node is a block id, or a row/column whose sizes add up to 1.
export const deskBlocks = ['TerminalChart', 'TerminalQuote', 'TerminalGainers', 'TerminalLosers', 'TerminalTrending'];
export const defaultDesk = () => ({
  dir: 'column',
  sizes: [0.615, 0.385],
  items: [
    { dir: 'row', sizes: [0.76, 0.24], items: ['TerminalChart', 'TerminalQuote'] },
    { dir: 'row', sizes: [1 / 3, 1 / 3, 1 / 3], items: ['TerminalGainers', 'TerminalLosers', 'TerminalTrending'] },
  ],
});
const leaf = (node) => typeof node === 'string';

export function validDesk(root) {
  const seen = [];
  const check = (node, depth) => {
    if (leaf(node)) return seen.push(node) > 0;
    return (
      !!node && typeof node === 'object' && depth < 6 &&
      Object.keys(node).length === 3 &&
      ['row', 'column'].includes(node.dir) &&
      Array.isArray(node.items) && Array.isArray(node.sizes) &&
      node.items.length > 1 && node.items.length <= deskBlocks.length &&
      node.sizes.length === node.items.length &&
      node.sizes.every((size) => Number.isFinite(size) && size > 0) &&
      Math.abs(node.sizes.reduce((a, b) => a + b, 0) - 1) < 0.01 &&
      node.items.every((item) => check(item, depth + 1))
    );
  };
  return check(root, 0) && seen.length === deskBlocks.length && deskBlocks.every((id) => seen.includes(id));
}

// Drops emptied groups, lifts single children, and merges a group into a parent of the same direction.
function tidy(node) {
  if (leaf(node) || !node) return node;
  const items = [], sizes = [];
  node.items.forEach((child, i) => {
    const item = tidy(child);
    if (!item) return;
    if (!leaf(item) && item.dir === node.dir)
      item.items.forEach((inner, j) => { items.push(inner); sizes.push(node.sizes[i] * item.sizes[j]); });
    else { items.push(item); sizes.push(node.sizes[i]); }
  });
  if (items.length < 2) return items[0] || null;
  const total = sizes.reduce((a, b) => a + b, 0);
  return { dir: node.dir, sizes: sizes.map((size) => size / total), items };
}
const replace = (node, id, next) =>
  leaf(node) ? (node === id ? next : node) : { ...node, items: node.items.map((item) => replace(item, id, next)) };

export function swapBlocks(root, a, b) {
  const map = (node) => leaf(node) ? (node === a ? b : node === b ? a : node) : { ...node, items: node.items.map(map) };
  return map(root);
}
// target is a block id, or null to dock along that side of the whole desk.
export function dockBlock(root, id, target, side) {
  if (id === target) return root;
  const rest = tidy(replace(root, id, null));
  const dir = side === 'left' || side === 'right' ? 'row' : 'column';
  const first = side === 'left' || side === 'top';
  const join = (node, share) => ({
    dir,
    sizes: first ? [share, 1 - share] : [1 - share, share],
    items: first ? [id, node] : [node, id],
  });
  return tidy(target === null ? join(rest, 0.3) : replace(rest, target, join(target, 0.5)));
}

// Fractions of the desk: a rectangle for every block, and a divider between neighbours.
export function measureDesk(root) {
  const blocks = {}, dividers = [];
  const walk = (node, x, y, width, height, path) => {
    if (leaf(node)) return void (blocks[node] = { x, y, width, height });
    const row = node.dir === 'row';
    let offset = 0;
    node.items.forEach((item, i) => {
      const size = node.sizes[i];
      if (i) dividers.push({
        path, index: i, dir: node.dir, length: row ? width : height,
        x: row ? x + offset * width : x, y: row ? y : y + offset * height,
        width: row ? 0 : width, height: row ? height : 0,
      });
      if (row) walk(item, x + offset * width, y, size * width, height, [...path, i]);
      else walk(item, x, y + offset * height, width, size * height, [...path, i]);
      offset += size;
    });
  };
  walk(root, 0, 0, 1, 1, []);
  return { blocks, dividers };
}
export const MIN_BLOCK = { row: 200, column: 130 };
export function minimumSize(node, dir) {
  if (leaf(node)) return MIN_BLOCK[dir];
  const sizes = node.items.map((item) => minimumSize(item, dir));
  return node.dir === dir ? sizes.reduce((a, b) => a + b, 0) : Math.max(...sizes);
}
// Moves one divider by a fraction of its group; pixels is that group's length, used to keep blocks readable.
export function resizeDesk(root, { path, index }, delta, pixels) {
  const next = structuredClone(root);
  const group = path.reduce((node, i) => node.items[i], next);
  const total = group.sizes[index - 1] + group.sizes[index];
  let [before, after] = [group.items[index - 1], group.items[index]].map((item) => minimumSize(item, group.dir) / pixels);
  if (before + after > total) { const fit = total / (before + after); before *= fit; after *= fit; }
  const size = Math.min(total - after, Math.max(before, group.sizes[index - 1] + delta));
  group.sizes[index - 1] = size;
  group.sizes[index] = total - size;
  return next;
}
// Outer strips dock to the whole desk, the outer quarter of a block splits it, its middle swaps.
export function dropTarget(blocks, id, x, y, edgeX = 0, edgeY = 0) {
  if (x < 0 || y < 0 || x > 1 || y > 1) return null;
  const outer = x < edgeX ? 'left' : x > 1 - edgeX ? 'right' : y < edgeY ? 'top' : y > 1 - edgeY ? 'bottom' : null;
  const half = (box, side) => ({
    x: side === 'right' ? box.x + box.width / 2 : box.x,
    y: side === 'bottom' ? box.y + box.height / 2 : box.y,
    width: side === 'left' || side === 'right' ? box.width / 2 : box.width,
    height: side === 'top' || side === 'bottom' ? box.height / 2 : box.height,
  });
  if (outer) {
    const size = 0.3, row = outer === 'left' || outer === 'right';
    return { target: null, side: outer, area: {
      x: outer === 'right' ? 1 - size : 0, y: outer === 'bottom' ? 1 - size : 0,
      width: row ? size : 1, height: row ? 1 : size } };
  }
  const hit = Object.entries(blocks).find(([, box]) => x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height);
  if (!hit || hit[0] === id) return null;
  const [target, box] = hit;
  const near = { left: (x - box.x) / box.width, top: (y - box.y) / box.height };
  near.right = 1 - near.left;
  near.bottom = 1 - near.top;
  const side = Object.keys(near).sort((a, b) => near[a] - near[b])[0];
  return near[side] < 0.25 ? { target, side, area: half(box, side) } : { target, side: 'center', area: box };
}
