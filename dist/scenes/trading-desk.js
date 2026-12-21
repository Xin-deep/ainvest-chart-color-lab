import { defaultDesk, measureDesk, minimumSize, resizeDesk, dropTarget, dockBlock, swapBlocks } from '../lib/dock-layout.js';

const place = (el, box) => {
  for (const [side, size] of [['left', box.x], ['top', box.y], ['width', box.width], ['height', box.height]])
    el.style[side] = size * 100 + '%';
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Blocks keep their DOM position and only change their box, so embedded charts never reload while docking.
export function tradingDesk(root, { editable, commit }) {
  const area = root.querySelector('.nf-widgets');
  const sections = Object.fromEntries([...area.children].map((section) => [section.dataset.block, section]));
  const preview = document.createElement('div');
  preview.className = 'nf-drop';
  preview.hidden = true;
  area.append(preview);
  let layout = defaultDesk(), measured, busy = false;

  function draw() {
    measured = measureDesk(layout);
    for (const [id, box] of Object.entries(measured.blocks)) place(sections[id], box);
    area.style.minWidth = Math.max(760, minimumSize(layout, 'row')) + 'px';
    area.style.minHeight = Math.max(586, minimumSize(layout, 'column')) + 'px';
    // Keep the divider being dragged: it holds the pointer capture.
    const old = [...area.querySelectorAll('.nf-divider-bar')];
    measured.dividers.forEach((divider, i) => {
      const bar = old[i] || document.createElement('div');
      bar.className = 'nf-divider-bar ' + divider.dir;
      place(bar, { ...divider });
      bar.onpointerdown = (event) => resize(event, bar, i);
      if (!old[i]) area.append(bar);
    });
    old.slice(measured.dividers.length).forEach((bar) => bar.remove());
  }
  const point = (event) => {
    const box = area.getBoundingClientRect();
    return { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
  };
  // Follows one pointer; Escape, a lost pointer or a cancelled gesture ends it without a change.
  function follow(event, el, move, end) {
    const id = event.pointerId;
    const stop = (done) => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onCancel);
      el.removeEventListener('lostpointercapture', onCancel);
      document.removeEventListener('keydown', onKey, true);
      busy = false;
      end(done);
    };
    const onMove = (next) => next.pointerId === id && move(next);
    const onUp = (next) => next.pointerId === id && stop(true);
    const onCancel = (next) => next.pointerId === id && stop(false);
    const onKey = (next) => {
      if (next.key !== 'Escape') return;
      next.preventDefault();
      next.stopPropagation();
      stop(false);
    };
    busy = true;
    el.setPointerCapture(id);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onCancel);
    el.addEventListener('lostpointercapture', onCancel);
    document.addEventListener('keydown', onKey, true);
  }
  function resize(event, bar, i) {
    if (event.button || busy || !editable()) return;
    event.preventDefault();
    const divider = measured.dividers[i], before = layout, start = point(event);
    const row = divider.dir === 'row';
    const pixels = divider.length * (row ? area.clientWidth : area.clientHeight);
    bar.classList.add('active');
    follow(event, bar, (next) => {
      const now = point(next);
      layout = resizeDesk(before, divider, (row ? now.x - start.x : now.y - start.y) / divider.length, pixels);
      draw();
    }, (done) => {
      bar.classList.remove('active');
      const result = layout;
      layout = before;
      if (done && !same(result, before)) commit(result);
      else draw();
    });
  }
  function drag(event, id) {
    if (event.button || busy || !editable() || event.target.closest('button')) return;
    const section = sections[id], head = event.currentTarget;
    let drop = null, moving = false, label;
    const begin = { x: event.clientX, y: event.clientY };
    follow(event, head, (next) => {
      if (!moving) {
        if (Math.hypot(next.clientX - begin.x, next.clientY - begin.y) < 5) return;
        moving = true;
        section.classList.add('dragging');
        area.classList.add('docking');
        label = document.createElement('div');
        label.className = 'nf-drag-label';
        label.textContent = section.querySelector('.nf-widget-head b').textContent;
        document.body.append(label);
      }
      label.style.transform = `translate(${next.clientX + 12}px, ${next.clientY + 12}px)`;
      const at = point(next);
      drop = dropTarget(measured.blocks, id, at.x, at.y, 14 / area.clientWidth, 14 / area.clientHeight);
      preview.hidden = !drop;
      if (drop) place(preview, drop.area);
    }, (done) => {
      if (!moving) return;
      section.classList.remove('dragging');
      area.classList.remove('docking');
      label.remove();
      preview.hidden = true;
      // The click that follows a drag must not also select the block.
      const swallow = (click) => { click.stopPropagation(); click.preventDefault(); };
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, true));
      if (!done || !drop) return;
      const next = drop.side === 'center' ? swapBlocks(layout, id, drop.target) : dockBlock(layout, id, drop.target, drop.side);
      if (!same(next, layout)) commit(next);
    });
  }
  for (const [id, section] of Object.entries(sections)) {
    // Replaced blocks get a new header, so listen on the block and check where the press began.
    section.addEventListener('pointerdown', (event) => {
      const head = event.target.closest('.nf-widget-head');
      if (head) drag({ button: event.button, target: event.target, currentTarget: head, pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY }, id);
    });
  }
  draw();
  return {
    sections,
    setLayout(next) {
      layout = next || defaultDesk();
      draw();
    },
    // Keyboard counterpart of dropping on a neighbour's middle.
    swapToward(id, key) {
      const from = measured.blocks[id], cx = from.x + from.width / 2, cy = from.y + from.height / 2;
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
      const near = Object.entries(measured.blocks)
        .filter(([other]) => other !== id)
        .map(([other, box]) => {
          const x = box.x + box.width / 2 - cx, y = box.y + box.height / 2 - cy;
          return { other, ahead: x * dx + y * dy, aside: Math.abs(x * dy) + Math.abs(y * dx) };
        })
        .filter(({ ahead }) => ahead > 0.01)
        .sort((a, b) => a.ahead + 2 * a.aside - b.ahead - 2 * b.aside)[0];
      if (near && editable()) commit(swapBlocks(layout, id, near.other));
    },
  };
}
