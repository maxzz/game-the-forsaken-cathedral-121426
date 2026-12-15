import { Container, Graphics, Text } from 'pixi.js';
import { Button } from '../../ui/Button';
import { COLORS, FONT_BODY } from '../../game/theme';

/**
 * The dialogue banner: advanced by hand, skippable. Shown before the first
 * roll and again as the results beat before the ending screen.
 */
export class DialogueOverlay extends Container {
  private readonly lineText: Text;
  readonly advanceButton: Button;
  onAdvance: (() => void) | null = null;
  onSkip: (() => void) | null = null;

  constructor() {
    super();
    const g = new Graphics();
    g.rect(0, 0, 1920, 1080).fill({ color: 0x000000, alpha: 0.32 });
    g.rect(0, 676, 1920, 404).fill({ color: 0x0d0805, alpha: 0.92 });
    g.rect(0, 676, 1920, 3).fill({ color: COLORS.goldDim });
    this.addChild(g);

    const speaker = new Text({
      text: 'T H E   C A T H E D R A L',
      style: { fontFamily: FONT_BODY, fontSize: 21, fill: COLORS.gold, fontWeight: 'bold' },
    });
    speaker.position.set(210, 712);
    this.addChild(speaker);

    this.lineText = new Text({
      text: '',
      style: { fontFamily: FONT_BODY, fontSize: 33, fill: COLORS.parchment, wordWrap: true, wordWrapWidth: 1480, lineHeight: 46 },
    });
    this.lineText.position.set(210, 756);
    this.addChild(this.lineText);

    this.advanceButton = new Button('Continue', 250, 58, { gold: true, fontSize: 25 });
    this.advanceButton.position.set(1420, 946);
    this.advanceButton.onClick = () => this.onAdvance?.();
    this.addChild(this.advanceButton);

    const skip = new Button('Skip ▸▸', 170, 58, { fontSize: 22 });
    skip.position.set(1220, 946);
    skip.onClick = () => this.onSkip?.();
    this.addChild(skip);
  }

  show(line: string, isLast: boolean): void {
    this.visible = true;
    this.lineText.text = line;
    this.advanceButton.setLabel(isLast ? 'Begin the Fight' : 'Continue');
  }

  hide(): void {
    this.visible = false;
  }
}
