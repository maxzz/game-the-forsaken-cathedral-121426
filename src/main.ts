import { GameApp } from './game/GameApp';

const host = document.getElementById('app');
const uiLayer = document.getElementById('ui-layer');
if (!host || !uiLayer) throw new Error('missing #app / #ui-layer mount points');

const game = new GameApp(host, uiLayer);
game.init().catch((err) => {
  console.error(err);
  const label = document.getElementById('loading-label');
  if (label) label.textContent = `Failed to load: ${err instanceof Error ? err.message : String(err)}`;
});
