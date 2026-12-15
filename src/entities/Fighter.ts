import { AnimatedSprite, Container, Graphics, Texture } from 'pixi.js';
import gsap from 'gsap';
import { REDUCED_MOTION, dur, killTweens } from '../game/motion';

export interface FighterOpts {
  id: string;
  idleFrames: Texture[];
  attackFrames: Texture[];
  /** Displayed sprite height in design pixels. */
  height: number;
  /** 1 faces right (heroes), -1 faces left (the warden). */
  facing: 1 | -1;
  accent: number;
}

export interface AttackAnimOpts {
  /** Lunge distance in design pixels toward the foe (0 = stands and casts). */
  lunge?: number;
  /** Playback speed multiplier over the base 0.17 frames/tick. */
  speed?: number;
  /** Fired at the strike moment (~halfway through the sheet). */
  onImpact?: () => void;
}

/**
 * A combatant on the cave floor: grounded sprite pair (idle loop + attack
 * sheet), soft shadow, guard ward ring. Position is the ground point under
 * the feet. `playAttack` resolves when the swing completes and the idle
 * loop resumes — the combat scene awaits it between every blow.
 */
export class Fighter extends Container {
  readonly id: string;
  readonly facing: 1 | -1;
  readonly spriteHeight: number;
  readonly accent: number;
  protected readonly body = new Container();
  private readonly idle: AnimatedSprite;
  private readonly attack: AnimatedSprite;
  private readonly ward: Graphics;
  homeX = 0;
  homeY = 0;
  private dead = false;

  constructor(opts: FighterOpts) {
    super();
    this.id = opts.id;
    this.facing = opts.facing;
    this.spriteHeight = opts.height;
    this.accent = opts.accent;

    const shadow = new Graphics();
    shadow.ellipse(0, 4, opts.height * 0.34, opts.height * 0.075).fill({ color: 0x000000, alpha: 0.42 });
    this.addChild(shadow);

    const setup = (sprite: AnimatedSprite) => {
      sprite.anchor.set(0.5, 1);
      // uniform scale (setting .height alone would only scale Y)
      const frameH = (sprite.textures[0] as Texture | undefined)?.orig.height || 512;
      sprite.scale.set(opts.height / frameH);
      sprite.position.set(0, 0);
      this.body.addChild(sprite);
      return sprite;
    };
    this.idle = setup(new AnimatedSprite(opts.idleFrames));
    this.idle.animationSpeed = 0.055;
    this.idle.loop = true;
    this.attack = setup(new AnimatedSprite(opts.attackFrames));
    this.attack.animationSpeed = 0.17;
    this.attack.loop = false;
    this.attack.visible = false;
    this.addChild(this.body);

    this.ward = new Graphics();
    this.ward.visible = false;
    this.addChild(this.ward);
    this.drawWard(opts.height * 0.52);
  }

  private drawWard(r: number): void {
    const g = this.ward;
    g.clear();
    const cy = -r * 1.05;
    const pts: number[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      pts.push(Math.cos(a) * r, cy + Math.sin(a) * r * 1.3);
    }
    g.poly(pts).fill({ color: this.accent, alpha: 0.1 });
    g.poly(pts).stroke({ color: this.accent, width: 2.5, alpha: 0.55 });
  }

  place(x: number, y: number): void {
    this.homeX = x;
    this.homeY = y;
    this.position.set(x, y);
  }

  playIdle(): void {
    if (this.dead) return;
    this.attack.visible = false;
    this.attack.stop();
    this.idle.visible = true;
    this.idle.play();
  }

  /** Play the attack sheet once (with optional lunge); resolves at its end. */
  playAttack(opts: AttackAnimOpts = {}): Promise<void> {
    if (this.dead) return Promise.resolve();
    const speed = 0.17 * (opts.speed ?? 1);
    const frames = this.attack.textures.length;
    const seconds = dur(REDUCED_MOTION ? 0.3 : frames / (speed * 60));

    this.idle.visible = false;
    this.attack.visible = true;
    this.attack.animationSpeed = speed;
    this.attack.loop = false;
    this.attack.gotoAndPlay(0);

    const lunge = REDUCED_MOTION ? 0 : (opts.lunge ?? 0);
    if (lunge > 0) {
      const from = this.homeX;
      const to = this.homeX + this.facing * lunge;
      const tl = gsap.timeline();
      tl.to(this, { x: to, duration: seconds * 0.34, ease: 'power2.out' }, seconds * 0.18)
        .to(this, { x: from, duration: seconds * 0.5, ease: 'power2.inOut' }, seconds * 0.52);
    }

    if (opts.onImpact) {
      gsap.delayedCall(seconds * 0.52, opts.onImpact);
    }

    return new Promise((resolve) => {
      gsap.delayedCall(seconds, () => {
        this.x = this.homeX;
        this.playIdle();
        resolve();
      });
    });
  }

  /** White-red hit flash on both sprites. */
  flashHit(): void {
    killTweens(this.body);
    const proxy = { v: 1 };
    const apply = () => {
      const t = proxy.v;
      const c = Math.round(0xffffff + (0xff6a5e - 0xffffff) * t);
      this.idle.tint = c;
      this.attack.tint = c;
    };
    apply();
    void gsap.to(proxy, {
      v: 0,
      duration: dur(0.22),
      ease: 'power1.out',
      onUpdate: apply,
      onComplete: () => {
        this.idle.tint = 0xffffff;
        this.attack.tint = 0xffffff;
      },
    });
  }

  /** Short recoil away from the blow. */
  recoil(): void {
    if (REDUCED_MOTION || this.dead) return;
    const dir = -this.facing;
    gsap.timeline()
      .to(this.body, { x: dir * 14, duration: 0.07, ease: 'power2.out' })
      .to(this.body, { x: 0, duration: 0.22, ease: 'elastic.out(1, 0.55)' });
  }

  private guarding = false;

  setGuarding(guarding: boolean): void {
    if (guarding === this.guarding) return;
    this.guarding = guarding;
    this.ward.visible = guarding;
    if (guarding) {
      killTweens(this.ward);
      this.ward.alpha = 0.65;
      gsap.to(this.ward, { alpha: 1, duration: 0.4, yoyo: true, repeat: -1, ease: 'sine.inOut' });
    } else {
      killTweens(this.ward);
      this.ward.alpha = 1;
    }
  }

  setDead(dead: boolean): void {
    this.dead = dead;
    if (dead) {
      this.idle.stop();
      this.attack.stop();
      this.attack.visible = false;
      this.idle.visible = true;
      this.idle.gotoAndStop(Math.min(2, this.idle.textures.length - 1));
      this.idle.tint = 0x8a8578;
      this.attack.tint = 0x8a8578;
      this.alpha = 0.72;
      const fall = REDUCED_MOTION ? 0 : -0.07 * this.facing;
      gsap.to(this.body, { rotation: fall, y: 6, duration: dur(0.5), ease: 'power2.out' });
    } else {
      this.idle.tint = 0xffffff;
      this.attack.tint = 0xffffff;
      this.alpha = 1;
      gsap.to(this.body, { rotation: 0, y: 0, duration: 0.3 });
      this.playIdle();
    }
  }

  get isDead(): boolean {
    return this.dead;
  }

  /** Chest height point (for impact FX / floating text). */
  chestPoint(): { x: number; y: number } {
    return { x: this.x, y: this.y - this.spriteHeight * 0.58 };
  }

  weaponTip(): { x: number; y: number } {
    return { x: this.x + this.facing * this.spriteHeight * 0.34, y: this.y - this.spriteHeight * 0.68 };
  }

  dispose(): void {
    killTweens(this.body);
    killTweens(this);
  }
}
