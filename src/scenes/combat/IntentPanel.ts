import { Container, Text } from 'pixi.js';
import { Panel } from '../../ui/Panel';
import { DiceView } from '../../entities/DiceView';
import { COLORS, FONT_BODY } from '../../game/theme';
import { acolyteById, fighterName } from '../../modules/state';
import type { EncounterState } from '../../modules/types';
import type { Texture } from 'pixi.js';

/** The warden's visible preparation: its dice in the open, card by card. */
export class IntentPanel extends Container {
  private readonly diceViews: DiceView[] = [];
  private readonly lines: Text[] = [];
  private readonly emptyText: Text;

  constructor(stone: Texture) {
    super();
    const panel = new Panel(492, 266, stone);
    this.addChild(panel);

    const title = new Text({
      text: 'THE WARDEN PREPARES',
      style: { fontFamily: FONT_BODY, fontSize: 21, fill: COLORS.wardenAmber, fontWeight: 'bold' },
    });
    title.position.set(22, 12);
    this.addChild(title);

    for (let i = 0; i < 3; i++) {
      const d = new DiceView(64, COLORS.wardenAmber, true);
      d.position.set(52 + i * 78, 62);
      d.visible = false;
      this.diceViews.push(d);
      this.addChild(d);
    }

    this.emptyText = new Text({
      text: 'Its bones are still in its claw…',
      style: { fontFamily: FONT_BODY, fontSize: 20, fill: COLORS.parchmentDim, fontStyle: 'italic' },
    });
    this.emptyText.position.set(22, 110);
    this.addChild(this.emptyText);

    for (let i = 0; i < 4; i++) {
      const t = new Text({
        text: '',
        style: { fontFamily: FONT_BODY, fontSize: 22, fill: COLORS.parchment },
      });
      t.position.set(22, 118 + i * 34);
      t.visible = false;
      this.lines.push(t);
      this.addChild(t);
    }
  }

  update(enc: EncounterState): void {
    const w = enc.warden;
    const rolled = w.dice.length > 0;
    this.diceViews.forEach((d, i) => {
      d.visible = i < w.dice.length;
      if (d.visible) d.setValue(w.dice[i]);
    });
    this.emptyText.visible = !rolled;

    const attacks = w.prep.filter((c) => c.kind !== 'guard');
    const held = w.prep.find((c) => c.kind === 'guard');
    const texts: { text: string; color: number }[] = [];
    attacks.forEach((c, i) => {
      const target = c.targetId ? fighterName(enc, c.targetId) : '—';
      const fallen = c.targetId ? (acolyteById(enc, c.targetId)?.hp ?? 1) <= 0 : false;
      const primary = i === 0;
      texts.push({
        text: `${primary ? '◆' : '◇'} ${c.kind === 'crush' ? 'Crush' : 'Smite'} ${c.die}${c.kind === 'crush' ? ' + 6' : ''} → ${target}${fallen ? ' (fallen!)' : ''}${primary ? '  PRIMARY' : ''}`,
        color: primary ? COLORS.wardenAmber : COLORS.parchment,
      });
    });
    if (held) {
      texts.push({
        text: `◇ Held die ${held.die} — its own guard`,
        color: 0x9db8cc,
      });
    }

    this.lines.forEach((t, i) => {
      const item = texts[i];
      t.visible = !!item;
      if (item) {
        t.text = item.text;
        t.style.fill = item.color;
      }
    });
  }
}
