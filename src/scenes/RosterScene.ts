import { Container, Graphics, Sprite, Text } from 'pixi.js';
import { Button } from '../ui/Button';
import { Panel } from '../ui/Panel';
import { TextField } from '../ui/TextField';
import { CaveBackdrop } from '../entities/CaveBackdrop';
import { DustMotes } from '../entities/DustMotes';
import { createPortrait } from '../entities/createFighter';
import { COLORS, FONT_BODY, FONT_TITLE } from '../game/theme';
import { CLASS_ORDER, classDef } from '../modules/classes';
import { MAX_PLAYERS } from '../modules/session';
import type { LoadedAssets } from '../game/assets';
import type { Store } from '../game/store';
import type { Viewport } from '../game/viewport';
import { dispose } from '../game/motion';
import type { AppState } from '../modules/types';
import type { Scene } from './Scene';
import { setName, setPartySize, beginEncounter } from '../modules/app';

interface RosterDeps {
  store: Store;
  assets: LoadedAssets;
  viewport: Viewport;
  uiLayer: HTMLElement;
}

/**
 * Roster screen: one to four acolytes on one shared screen. Slot i brings
 * a distinct player type (class); the first registered is the host.
 */
export class RosterScene implements Scene {
  readonly container = new Container();
  private readonly deps: RosterDeps;
  private readonly backdrop: CaveBackdrop;
  private readonly fields: TextField[] = [];
  private readonly countButtons: Button[] = [];
  private readonly rowAlphas: Container[] = [];
  private readonly beginButton: Button;

  constructor(deps: RosterDeps) {
    this.deps = deps;
    const { assets, viewport, uiLayer, store } = deps;

    this.backdrop = new CaveBackdrop(assets.background);
    this.container.addChild(this.backdrop);
    const dim = new Graphics();
    dim.rect(0, 0, 1920, 1080).fill({ color: 0x000000, alpha: 0.52 });
    this.container.addChild(dim);

    const emblem = new Sprite(assets.emblem);
    emblem.scale.set(210 / assets.emblem.orig.height);
    emblem.anchor.set(0.5, 0);
    emblem.position.set(960, 22);
    this.container.addChild(emblem);

    const title = new Text({
      text: 'THE FORSAKEN CATHEDRAL',
      style: { fontFamily: FONT_TITLE, fontSize: 66, fill: COLORS.gold, fontWeight: 'bold', align: 'center' },
    });
    title.anchor.set(0.5, 0);
    title.position.set(960, 238);
    this.container.addChild(title);

    const sub = new Text({
      text: 'A cathedral swallowed by a cave. Four acolytes descend. One warden waits.',
      style: { fontFamily: FONT_BODY, fontSize: 25, fill: COLORS.parchment, fontStyle: 'italic', align: 'center' },
    });
    sub.anchor.set(0.5, 0);
    sub.position.set(960, 322);
    this.container.addChild(sub);

    // party panel
    const panelX = 430;
    const panelY = 392;
    const panelW = 1060;
    const header = new Text({
      text: 'THE PARTY — one screen, shared mouse',
      style: { fontFamily: FONT_BODY, fontSize: 22, fill: COLORS.gold, fontWeight: 'bold' },
    });
    const countLabel = new Text({
      text: 'Acolytes:',
      style: { fontFamily: FONT_BODY, fontSize: 22, fill: COLORS.parchment },
    });
    countLabel.position.set(panelX + panelW - 360, panelY + 16);
    this.container.addChild(new Panel(panelW, 404, assets.stone));
    this.container.children[this.container.children.length - 1].position.set(panelX, panelY);
    header.position.set(panelX + 30, panelY + 16);
    this.container.addChild(header, countLabel);

    for (let n = 1; n <= MAX_PLAYERS; n++) {
      const btn = new Button(String(n), 56, 44, { gold: n === 2, fontSize: 24 });
      btn.position.set(panelX + panelW - 270 + (n - 1) * 66, panelY + 12);
      btn.onClick = () => store.update((s) => setPartySize(s, n));
      this.countButtons.push(btn);
      this.container.addChild(btn);
    }

    CLASS_ORDER.forEach((classId, i) => {
      const cls = classDef(classId);
      const row = new Container();
      const rowY = panelY + 66 + i * 82;
      row.position.set(panelX, rowY);
      const portrait = createPortrait(classId, assets, 74);
      portrait.position.set(74, 74);
      row.addChild(portrait);

      const name = new Text({
        text: cls.title,
        style: { fontFamily: FONT_BODY, fontSize: 27, fill: cls.color === 0xe0a93e ? 0xf5cd72 : COLORS.parchment, fontWeight: 'bold' },
      });
      name.position.set(128, 6);
      const trait = new Text({
        text: `${cls.traitName} — ${cls.traitText}`,
        style: { fontFamily: FONT_BODY, fontSize: 19, fill: COLORS.parchmentDim },
      });
      trait.position.set(128, 40);
      row.addChild(name, trait);

      if (i === 0) {
        const host = new Text({
          text: 'HOST',
          style: { fontFamily: FONT_BODY, fontSize: 16, fill: 0x2a1a05, fontWeight: 'bold' },
        });
        const badge = new Graphics();
        badge.roundRect(0, 0, 64, 26, 6).fill({ color: COLORS.gold });
        const badgeWrap = new Container();
        badgeWrap.addChild(badge, host);
        host.position.set(32, 13);
        host.anchor.set(0.5);
        badgeWrap.position.set(panelX + panelW - 96, rowY + 10);
        this.container.addChild(badgeWrap);
      }

      this.rowAlphas.push(row);
      this.container.addChild(row);

      const field = new TextField(
        uiLayer,
        viewport,
        panelX + 560,
        rowY + 14,
        400,
        52,
        store.getState().names[i] ?? cls.defaultName,
      );
      field.onInput = (value) => store.update((s) => setName(s, i, value));
      this.fields.push(field);
    });

    this.beginButton = new Button('Begin the Descent', 440, 68, { gold: true, fontSize: 30 });
    this.beginButton.position.set(740, 824);
    this.beginButton.onClick = () => store.update((s) => beginEncounter(s));
    this.container.addChild(this.beginButton);

    const help = new Text({
      text: 'Roll, queue a card onto each die, and lock — then the host sets the order.\nEnter / Space: gold button   ·   1–5: action cards   ·   L: chronicle   ·   M: sound',
      style: { fontFamily: FONT_BODY, fontSize: 20, fill: COLORS.parchmentDim, align: 'center', lineHeight: 30 },
    });
    help.anchor.set(0.5, 0);
    help.position.set(960, 926);
    this.container.addChild(help);

    const dust = new DustMotes(26);
    dust.name = 'rosterDust';
    this.container.addChild(dust);
  }

  refresh(state: AppState): void {
    this.countButtons.forEach((btn, i) => {
      btn.alpha = state.partySize === i + 1 ? 1 : 0.45;
    });
    this.rowAlphas.forEach((row, i) => {
      row.alpha = i < state.partySize ? 1 : 0.32;
    });
    this.fields.forEach((field, i) => {
      field.setEnabled(i < state.partySize);
      const name = state.names[i] ?? '';
      if (field.value !== name && document.activeElement !== field.input) {
        field.input.value = name;
      }
      field.show();
    });
    this.beginButton.setEnabled(state.partySize >= 1);
  }

  onLayout(): void {
    this.fields.forEach((f) => f.layout());
  }

  pressPrimary(): boolean {
    this.beginButton.press();
    return true;
  }

  destroy(): void {
    this.fields.forEach((f) => f.dispose());
    this.backdrop.dispose();
    dispose(this.container);
  }
}
