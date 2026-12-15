import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { Button } from '../ui/Button';
import { CaveBackdrop } from '../entities/CaveBackdrop';
import { DustMotes } from '../entities/DustMotes';
import { COLORS, FONT_BODY, FONT_TITLE } from '../game/theme';
import { DEFEAT_LINES, VICTORY_LINES } from '../modules/config';
import { livingAcolytes } from '../modules/state';
import { toRoster } from '../modules/app';
import { dispose } from '../game/motion';
import type { LoadedAssets } from '../game/assets';
import type { Store } from '../game/store';
import type { AppState } from '../modules/types';
import type { Scene } from './Scene';

/** Campaign ending: the dedicated screen after the results banner. */
export class EndingScene implements Scene {
  readonly container = new Container();
  private readonly backdrop: CaveBackdrop;
  private readonly title: Text;
  private readonly body: Text;
  private readonly playAgain: Button;
  private shownFor: string | null = null;

  constructor(store: Store, assets: LoadedAssets) {
    this.backdrop = new CaveBackdrop(assets.background);
    this.container.addChild(this.backdrop);
    const dim = new Graphics();
    dim.rect(0, 0, 1920, 1080).fill({ color: 0x000000, alpha: 0.58 });
    this.container.addChild(dim);

    const emblem = new Sprite(assets.emblem);
    emblem.scale.set(190 / assets.emblem.orig.height);
    emblem.alpha = 0.9;
    emblem.anchor.set(0.5, 0);
    emblem.position.set(960, 70);
    this.container.addChild(emblem);

    this.title = new Text({
      text: 'VICTORY',
      style: { fontFamily: FONT_TITLE, fontSize: 88, fill: COLORS.gold, fontWeight: 'bold', align: 'center' },
    });
    this.title.anchor.set(0.5, 0);
    this.title.position.set(960, 292);
    this.container.addChild(this.title);

    this.body = new Text({
      text: '',
      style: { fontFamily: FONT_BODY, fontSize: 28, fill: COLORS.parchment, align: 'center', lineHeight: 44 },
    });
    this.body.anchor.set(0.5, 0);
    this.body.position.set(960, 410);
    this.container.addChild(this.body);

    this.playAgain = new Button('Play Again', 360, 66, { gold: true, fontSize: 28 });
    this.playAgain.position.set(780, 760);
    this.playAgain.onClick = () => store.update((s) => toRoster(s));
    this.container.addChild(this.playAgain);

    this.container.addChild(new DustMotes(22));
  }

  refresh(state: AppState): void {
    const enc = state.encounter;
    if (!enc) return;
    const key = `${enc.result}-${enc.round}-${enc.warden.hp}`;
    if (key === this.shownFor) return;
    this.shownFor = key;
    const victory = enc.result === 'victory';
    this.title.text = victory ? 'VICTORY' : 'DEFEAT';
    this.title.style.fill = victory ? COLORS.gold : 0xd64545;
    const lines = victory ? VICTORY_LINES : DEFEAT_LINES;
    const standing = livingAcolytes(enc);
    const fallen = enc.acolytes.filter((a) => a.hp <= 0);
    const stats = [
      lines.join('\n'),
      '',
      `Rounds fought: ${enc.round}`,
      victory
        ? `The Warden falls. Standing: ${standing.map((a) => `${a.name} (${a.hp})`).join(', ') || 'no one'}`
        : `The Warden remains (${enc.warden.hp} health). Fallen: ${fallen.map((a) => a.name).join(', ')}`,
    ];
    this.body.text = stats.join('\n');
  }

  pressPrimary(): boolean {
    this.playAgain.press();
    return true;
  }

  destroy(): void {
    this.backdrop.dispose();
    dispose(this.container);
  }
}
