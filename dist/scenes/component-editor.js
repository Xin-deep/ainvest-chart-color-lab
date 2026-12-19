import { choices } from '../lib/component.js';
import { openUiExamples } from './type-openui.js';

export function thumbnails(grid, replace, theme) {
  const fit = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const host = target.closest('.component-thumb');
      const block = host.firstElementChild;
      if (block.offsetHeight)
        block.style.transform =
          'scale(' +
          Math.min((host.clientWidth - 8) / 350, 86 / block.offsetHeight) +
          ')';
    }
  });
  for (const name of choices) {
    const button = document.createElement('button');
    button.dataset.choice = name;
    const thumb = document.createElement('div');
    thumb.className = 'component-thumb';
    thumb.inert = true;
    openUiExamples(thumb, [name]);
    const block = thumb.firstElementChild;
    block.dataset.appearance = theme;
    button.append(thumb, name);
    button.onclick = () => replace(name);
    grid.append(button);
    fit.observe(thumb);
    fit.observe(block);
  }
}
