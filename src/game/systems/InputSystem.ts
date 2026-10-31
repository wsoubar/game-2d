import Phaser from 'phaser';
export class InputSystem {
  private keys: Record<string, Phaser.Input.Keyboard.Key>;
  private pressed = new Set<string>();
  private disposers: (() => void)[] = [];
  constructor(scene: Phaser.Scene) {
    this.keys = scene.input.keyboard!.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,J,SPACE,K,ESC') as Record<string, Phaser.Input.Keyboard.Key>;
    scene.input.keyboard!.addCapture(['SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
    document.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(button => {
      const key = button.dataset.key!;
      const down = (e: PointerEvent) => { e.preventDefault(); button.setPointerCapture(e.pointerId); this.pressed.add(key); };
      const up = () => this.pressed.delete(key);
      button.addEventListener('pointerdown', down);
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      this.disposers.push(() => { button.removeEventListener('pointerdown', down); button.removeEventListener('pointerup', up); button.removeEventListener('pointercancel', up); });
    });
  }
  get x() { return Number(this.keys.D.isDown || this.keys.RIGHT.isDown || this.pressed.has('right')) - Number(this.keys.A.isDown || this.keys.LEFT.isDown || this.pressed.has('left')); }
  get y() { return Number(this.keys.S.isDown || this.keys.DOWN.isDown || this.pressed.has('down')) - Number(this.keys.W.isDown || this.keys.UP.isDown || this.pressed.has('up')); }
  get attack() { return this.keys.J.isDown || this.keys.SPACE.isDown || this.pressed.has('attack'); }
  get special() { return this.keys.K.isDown || this.pressed.has('special'); }
  get pause() { return Phaser.Input.Keyboard.JustDown(this.keys.ESC); }
  clear() { this.pressed.clear(); Object.values(this.keys).forEach(key => key.reset()); }
  destroy() { this.disposers.forEach(fn => fn()); }
}
