import { choices, catalog, label } from '../lib/component.js';
import { openUiExamples } from './type-openui.js';

let selectSource;
export function revealChoice(key) {
  if (key === 'News') return;
  document.getElementById('gallerySearch').value = '';
  selectSource(key.startsWith('ai-') ? 'ai' : 'openui');
  document
    .querySelector('#roles [aria-pressed=true]')
    ?.scrollIntoView({ block: 'nearest' });
}

export function thumbnails(grid, replace, theme) {
  const search = document.getElementById('gallerySearch');
  const tabs = document.querySelectorAll('[data-source]');
  let source = 'openui';
  const fit = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const host = target.closest('.component-thumb');
      const block = host.firstElementChild;
      if (block.offsetHeight && host.clientWidth)
        block.style.transform =
          'scale(' +
          Math.min((host.clientWidth - 8) / 350, 86 / block.offsetHeight) +
          ')';
    }
  });
  for (const name of choices) {
    const button = document.createElement('button');
    button.dataset.choice = name;
    button.title = catalog[name]?.slice(0, 3).join(' · ') || name;
    const thumb = document.createElement('div');
    thumb.className = 'component-thumb';
    thumb.inert = true;
    if (catalog[name] && !name.startsWith('ai-')) {
      const image = new Image();
      image.loading = 'lazy';
      image.alt = '';
      image.src = new URL(
        '../assets/components/thumbs/' + name + '.webp',
        import.meta.url
      );
      thumb.append(image);
    } else {
      openUiExamples(thumb, [name]);
      const block = thumb.firstElementChild;
      block.dataset.appearance = theme;
      fit.observe(thumb);
      fit.observe(block);
    }
    button.append(thumb, label(name));
    if (!catalog[name]) {
      const note = document.createElement('small');
      note.textContent = '对话原例';
      button.append(note);
    }
    button.onclick = () => replace(name);
    grid.append(button);
  }
  selectSource = (next) => {
    source = next;
    for (const tab of tabs) {
      const active = tab.dataset.source === source;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-pressed', active);
    }
    const query = search.value.trim().toLowerCase();
    let count = 0;
    for (const button of grid.children) {
      const name = button.dataset.choice;
      button.hidden =
        name.startsWith('ai-') !== (source === 'ai') ||
        !(button.title + ' ' + name).toLowerCase().includes(query);
      if (!button.hidden) count++;
    }
    document.getElementById('galleryEmpty').hidden = !!count;
  };
  for (const tab of tabs) tab.onclick = () => selectSource(tab.dataset.source);
  search.oninput = () => selectSource(source);
  selectSource(source);
}
