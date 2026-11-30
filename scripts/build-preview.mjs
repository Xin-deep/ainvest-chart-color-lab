import { readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const read = name => readFile(new URL(name, root), 'utf8');
const modules = ['dist/lib/supabase-sync.js', 'dist/lib/cloudflare-sync.js', 'dist/lib/live-sync.js', 'dist/lib/mobile-preview.js', 'dist/lib/colorjs-picker.js', 'dist/lib/chart-style.js', 'dist/lib/colors.js', 'dist/lib/oklch.js', 'dist/lib/palette-checks.js', 'dist/lib/palettes.js', 'dist/data/presets.js', 'dist/data/financial-reference.js', 'dist/data/financial-shared.js', 'dist/scenes/financial.js', 'dist/scenes/custom.js', 'dist/scenes/comparison.js', 'dist/scenes/financial-extras.js', 'dist/scenes/color-checks.js', 'dist/data/aime-reference.js', 'dist/scenes/aime.js', 'dist/data/terminal-reference.js', 'dist/data/terminal-dark-reference.js', 'dist/data/workspace-reference.js', 'dist/data/scene-charts.js', 'dist/scenes/terminal.js', 'dist/scenes/workspace-terminal.js', 'dist/app.js'];
const code = (await Promise.all(modules.map(read))).map(source => source.replace(/^export \{[^}]+\};?\s*$/gm, '').replace(/^import .*;\s*$/gm, '').replace(/^export /gm, '')).join('\n')
  // Every scene is inline in the single file, so lazy loading resolves immediately.
  .replace("import('./scenes/terminal.js')", 'Promise.resolve({ renderTerminalScene, applyTerminalPalette, terminalChartSlots })')
  .replace("import('./scenes/workspace-terminal.js')", 'Promise.resolve({ renderWorkspaceTerminal, applyWorkspacePalette, workspaceChartSlots })');
const css = await read('dist/styles.css');
const engine = await read('dist/vendor/vis-lab.bundle.js');
const html = (await read('dist/index.html'))
  .replace('<link rel="stylesheet" href="./styles.css" />', () => `<style>${css}</style>`)
  .replace('<script src="./vendor/vis-lab.bundle.js"></script>', () => `<script>${engine.replaceAll('</script', '<\\/script')}</script>`)
  .replace('<script type="module" src="./app.js?v=0.28.0"></script>', () => `<script type="module">${code.replaceAll('</script', '<\\/script')}</script>`);
await writeFile(new URL('preview.html', root), html);
console.log('已生成离线预览：preview.html');
