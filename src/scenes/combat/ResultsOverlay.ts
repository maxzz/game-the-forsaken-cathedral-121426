import { Container, Text } from 'pixi.js';
import { Button } from '../../ui/Button';
import { Panel } from '../../ui/Panel';
import { COLORS, FONT_BODY } from '../../game/theme';
import type { Texture } from 'pixi.js';

/** Victory/defeat banner, shown after the last blow and before the ending. */
export class ResultsOverlay extends Container {
  private readonly title: Text;
  private readonly body: Text;
  onContinue: (() => void) | null = null;

  constructor(stone: Texture) {
    super();
    this.visible = false;
    const panel = new Panel(820, 400, stone);
    panel.position.set(550, 300);
    this.addChild(panel);

    this.title = new Text({
      text: 'VICTORY',
      style: { fontFamily: FONT_BODY, fontSize: 72, fill: COLORS.gold, fontWeight: 'bold', align: 'center' },
    });
    this.title.anchor.set(0.5, 0);
    this.title.position.set(960, 352);
    this.addChild(this.title);

    this.body = new Text({
      text: '',
      style: { fontFamily: FONT_BODY, fontSize: 27, fill: COLORS.parchment, align: 'center', wordWrap: true, wordWrapWidth: 680, lineHeight: 40 },
    });
    this.body.anchor.set(0.5, 0);
    this.body.position.set(960, 466);
    this.addChild(this.body);

    const btn = new Button('Continue', 300, 62, { gold: true, fontSize: 27 });
    btn.position.set(810, 596);
    btn.onClick = () => this.onContinue?.();
    this.addChild(btn);
  }

  show(result: 'victory' | 'defeat', lines: string[]): void {
    this.visible = true;
    this.title.text = result === 'victory' ? 'VICTORY' : 'DEFEAT';
    this.title.style.fill = result === 'victory' ? COLORS.gold : 0xd64545;
    this.body.text = lines.join('\n');
  }

  hide(): void {
    this.visible = false;
  }
}
