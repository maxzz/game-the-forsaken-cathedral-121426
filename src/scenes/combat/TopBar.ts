import { Container, Graphics, Text } from 'pixi.js';
import { COLORS, FONT_BODY } from '../../game/theme';
import { IconButton } from '../../ui/IconButton';

/** Slim header: title, round counter, sound + chronicle toggles. */
export class TopBar extends Container {
  private readonly roundText: Text;
  private readonly soundBtn: IconButton;
  onToggleSound: (() => void) | null = null;
  onToggleLog: (() => void) | null = null;

  constructor() {
    super();
    const shade = new Graphics();
    shade.rect(0, 0, 1920, 84).fill({ color: 0x000000, alpha: 0.38 });
    shade.rect(0, 84, 1920, 2).fill({ color: COLORS.goldDim, alpha: 0.55 });
    this.addChild(shade);

    const title = new Text({
      text: 'THE FORSAKEN CATHEDRAL',
      style: { fontFamily: FONT_BODY, fontSize: 30, fill: COLORS.gold, fontWeight: 'bold' },
    });
    title.position.set(36, 26);
    this.addChild(title);

    const sub = new Text({
      text: 'the cave cathedral  ·  the Cave Warden',
      style: { fontFamily: FONT_BODY, fontSize: 18, fill: COLORS.parchmentDim, fontStyle: 'italic' },
    });
    sub.position.set(38, 60);
    this.addChild(sub);

    this.roundText = new Text({
      text: '',
      style: { fontFamily: FONT_BODY, fontSize: 26, fill: COLORS.parchment, fontWeight: 'bold' },
    });
    this.roundText.anchor.set(0.5, 0.5);
    this.roundText.position.set(960, 44);
    this.addChild(this.roundText);

    this.soundBtn = new IconButton('soundOn', 27);
    this.soundBtn.position.set(1786, 42);
    this.soundBtn.onClick = () => this.onToggleSound?.();
    const logBtn = new IconButton('log', 27);
    logBtn.position.set(1858, 42);
    logBtn.onClick = () => this.onToggleLog?.();
    this.addChild(this.soundBtn, logBtn);
  }

  setRound(round: number): void {
    this.roundText.text = `— Round ${round} —`;
  }

  setMuted(muted: boolean): void {
    this.soundBtn.setKind(muted ? 'soundOff' : 'soundOn');
  }
}
