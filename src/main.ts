import Phaser from 'phaser';
import './style.css';
import { StreetScene } from './game/scenes/StreetScene';
import { mountUI } from './game/ui/HUD';

mountUI();
export const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-canvas',
  width: 1120,
  height: 600,
  backgroundColor: '#111520',
  pixelArt: false,
  antialias: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [StreetScene],
  input: { keyboard: true },
});
// Match the frame to the fitted canvas, including the HUD, instead of leaving side gutters.
const frame = document.querySelector<HTMLElement>('.game-frame')!;
const viewport = document.querySelector<HTMLElement>('.viewport')!;
const fitFrame = new ResizeObserver(() => {
  const width = window.innerWidth > 800 ? `${viewport.clientHeight * 1120 / 600 + 2}px` : '100%';
  if (frame.style.getPropertyValue('--fitted-width') !== width) {
    frame.style.setProperty('--fitted-width', width);
    game.scale.refresh();
  }
});
fitFrame.observe(viewport);
window.addEventListener('pagehide', () => { fitFrame.disconnect(); game.destroy(true); }, { once: true });
