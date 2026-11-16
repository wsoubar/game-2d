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
window.addEventListener('pagehide', () => game.destroy(true), { once: true });
