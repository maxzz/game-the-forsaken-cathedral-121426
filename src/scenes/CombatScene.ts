import { Container, Ticker, type Texture } from 'pixi.js';
import { CaveBackdrop } from '../entities/CaveBackdrop';
import { DustMotes } from '../entities/DustMotes';
import { HealthPlate } from '../entities/HealthPlate';
import { createHero, createWarden } from '../entities/createFighter';
import type { Fighter } from '../entities/Fighter';
import { WARDEN_ID, type BlowEvent, type EncounterState } from '../modules/types';
import { classDef } from '../modules/classes';
import { DEFEAT_LINES, VICTORY_LINES, INTRO_LINES } from '../modules/config';
import {
  advanceDialogue,
  assignAction,
  beginResolve,
  lockQueue,
  moveInOrder,
  rollRound,
  skipDialogue,
  stepResolve,
} from '../modules/encounter';
import { acolyteById, currentPlanner } from '../modules/state';
import { systemRng } from '../modules/dice';
import { withEncounter } from '../modules/app';
import { audio } from '../game/audio';
import { COLORS } from '../game/theme';
import { delay, dispose, shake } from '../game/motion';
import { spawnFloatingText } from '../ui/FloatingText';
import { Toast } from '../ui/Toast';
import { playImpactSparks } from '../fx/ImpactSparks';
import { playSlashArc } from '../fx/SlashArc';
import { playProjectile } from '../fx/Projectile';
import { playHolyBeam } from '../fx/HolyBeam';
import { playHealMotes } from '../fx/HealMotes';
import { playWardFlash } from '../fx/WardFlash';
import { playDustBurst } from '../fx/DustBurst';
import { TopBar } from './combat/TopBar';
import { IntentPanel } from './combat/IntentPanel';
import { CombatLog } from './combat/CombatLog';
import { RollPanel } from './combat/RollPanel';
import { PlanPanel } from './combat/PlanPanel';
import { ConfirmPanel } from './combat/ConfirmPanel';
import { ResolvePanel } from './combat/ResolvePanel';
import { DialogueOverlay } from './combat/DialogueOverlay';
import { ResultsOverlay } from './combat/ResultsOverlay';
import { DiceTray } from './combat/DiceTray';
import type { LoadedAssets } from '../game/assets';
import type { Store } from '../game/store';
import type { AppState } from '../modules/types';
import type { Scene } from './Scene';

const DOCK_Y = 872;

function heroSlots(n: number): { x: number; y: number }[] {
  switch (n) {
    case 1:
      return [{ x: 440, y: 816 }];
    case 2:
      return [
        { x: 350, y: 802 },
        { x: 565, y: 828 },
      ];
    case 3:
      return [
        { x: 300, y: 798 },
        { x: 482, y: 824 },
        { x: 664, y: 802 },
      ];
    default:
      return [
        { x: 248, y: 796 },
        { x: 428, y: 822 },
        { x: 608, y: 798 },
        { x: 788, y: 826 },
      ];
  }
}

interface CombatDeps {
  store: Store;
  assets: LoadedAssets;
  stone: Texture;
  ticker: Ticker;
}

/**
 * The combat screen: cave backdrop, fighters, and the dock of panels.
 * Resolution is choreographed here: each blow commits to the store, then
 * plays the actor's attack animation (lunge, cast, projectile, impact FX,
 * floating numbers) before the next command may pass.
 */
export class CombatScene implements Scene {
  readonly container = new Container();
  private readonly deps: CombatDeps;
  private readonly backdrop: CaveBackdrop;
  private readonly dust: DustMotes;
  private readonly fightersLayer = new Container();
  private readonly fxLayer = new Container();
  private readonly platesLayer = new Container();
  private readonly fighters = new Map<string, Fighter>();
  private readonly plates = new Map<string, HealthPlate>();
  private readonly topBar: TopBar;
  private readonly intent: IntentPanel;
  private readonly logPanel: CombatLog;
  private readonly rollPanel: RollPanel;
  private readonly planPanel: PlanPanel;
  private readonly confirmPanel: ConfirmPanel;
  private readonly resolvePanel: ResolvePanel;
  private readonly dialogue: DialogueOverlay;
  private readonly results: ResultsOverlay;
  private readonly tray: DiceTray;
  private readonly toast = new Toast();
  private busy = false;
  private resultsStungFor: string | null = null;
  private readonly onTick = (ticker: Ticker) => {
    this.backdrop.update(ticker.deltaMS);
    this.dust.update(ticker.deltaMS);
  };

  constructor(deps: CombatDeps) {
    this.deps = deps;
    const { assets, stone, ticker } = deps;

    this.backdrop = new CaveBackdrop(assets.background);
    this.dust = new DustMotes(40);
    this.container.addChild(this.backdrop, this.dust, this.fightersLayer, this.fxLayer, this.platesLayer);

    this.topBar = new TopBar();
    this.topBar.onToggleSound = () => {
      audio.toggle();
      this.topBar.setMuted(audio.muted);
    };
    this.topBar.onToggleLog = () => this.toggleLog();
    this.container.addChild(this.topBar);
    this.topBar.setMuted(audio.muted);

    this.intent = new IntentPanel(stone);
    this.intent.position.set(714, 92);
    this.container.addChild(this.intent);

    this.logPanel = new CombatLog(stone);
    this.logPanel.position.set(36, 108);
    this.logPanel.visible = false;
    this.container.addChild(this.logPanel);

    // fighters from the current encounter
    const enc = deps.store.getState().encounter;
    if (enc) this.buildFighters(enc);

    this.rollPanel = new RollPanel(stone);
    this.rollPanel.onRoll = () => void this.handleRoll();

    this.planPanel = new PlanPanel(stone, assets, {
      onAssign: (acolyteId, dieIndex, actionId) =>
        this.dispatch((e) => assignAction(e, acolyteId, dieIndex, actionId)),
      onLock: () => this.dispatch((e) => lockQueue(e)),
      onInvalid: (msg) => this.toast.show(msg, 960, 700),
    });

    this.confirmPanel = new ConfirmPanel(stone, assets, {
      onMove: (acolyteId, dir) => this.dispatch((e) => moveInOrder(e, acolyteId, dir)),
      onBegin: () => this.dispatch((e) => beginResolve(e)),
    });

    this.resolvePanel = new ResolvePanel(stone);
    this.resolvePanel.onStep = () => void this.stepOnce();
    this.resolvePanel.onAll = () => void this.resolveAll();

    for (const panel of [this.rollPanel, this.planPanel, this.confirmPanel, this.resolvePanel]) {
      panel.position.set(40, DOCK_Y);
      panel.visible = false;
      this.container.addChild(panel);
    }

    this.dialogue = new DialogueOverlay();
    this.dialogue.visible = false;
    this.dialogue.onAdvance = () => this.dispatch((e) => advanceDialogue(e));
    this.dialogue.onSkip = () => this.dispatch((e) => skipDialogue(e));
    this.container.addChild(this.dialogue);

    this.results = new ResultsOverlay(stone);
    this.results.onContinue = () =>
      this.deps.store.update((s) => ({ ...s, screen: 'ending' as const }));
    this.container.addChild(this.results);

    this.tray = new DiceTray();
    this.container.addChild(this.tray, this.toast);

    ticker.add(this.onTick);
    if (enc) this.refresh(deps.store.getState());
  }

  // --- setup ---------------------------------------------------------------

  private buildFighters(enc: EncounterState): void {
    const { assets } = this.deps;
    const slots = heroSlots(enc.acolytes.length);
    enc.acolytes.forEach((a, i) => {
      const fighter = createHero(a.classId, assets);
      fighter.place(slots[i].x, slots[i].y);
      fighter.playIdle();
      this.fighters.set(a.id, fighter);
      this.fightersLayer.addChild(fighter);

      const plate = new HealthPlate(classDef(a.classId).color, 196);
      plate.position.set(slots[i].x, slots[i].y - fighter.spriteHeight - 26);
      this.plates.set(a.id, plate);
      this.platesLayer.addChild(plate);
    });

    const warden = createWarden(assets);
    warden.place(1505, 842);
    warden.playIdle();
    this.fighters.set(WARDEN_ID, warden);
    this.fightersLayer.addChild(warden);

    const wPlate = new HealthPlate(COLORS.wardenAmber, 250, 28);
    wPlate.position.set(1505, 842 - warden.spriteHeight - 30);
    this.plates.set(WARDEN_ID, wPlate);
    this.platesLayer.addChild(wPlate);
  }

  private dispatch(fn: (enc: EncounterState) => EncounterState): void {
    this.deps.store.update((s) => (s.encounter ? withEncounter(s, fn(s.encounter)) : s));
  }

  private encounter(): EncounterState | null {
    return this.deps.store.getState().encounter;
  }

  // --- refresh ---------------------------------------------------------------

  refresh(state: AppState): void {
    if (this.busy) return; // animation in flight: redraw when it lands
    const enc = state.encounter;
    if (!enc) return;

    this.topBar.setRound(enc.round);
    this.topBar.setMuted(audio.muted);
    this.intent.update(enc);
    this.logPanel.update(enc.log);

    const planner = enc.phase === 'plan' ? currentPlanner(enc) : undefined;
    const activeId =
      planner?.id ?? (enc.phase === 'resolve' ? enc.resolveQueue[enc.resolveCursor]?.actorId : undefined);

    for (const a of enc.acolytes) {
      const fighter = this.fighters.get(a.id);
      const plate = this.plates.get(a.id);
      const dead = a.hp <= 0;
      if (fighter && fighter.isDead !== dead) fighter.setDead(dead);
      fighter?.setGuarding(a.block > 0 && !dead);
      plate?.update({ name: a.name, hp: a.hp, maxHp: a.maxHp, block: a.block, active: activeId === a.id, dead });
    }
    const wFighter = this.fighters.get(WARDEN_ID);
    const wDead = enc.warden.hp <= 0;
    if (wFighter && wFighter.isDead !== wDead) wFighter.setDead(wDead);
    wFighter?.setGuarding(enc.warden.block > 0 && !wDead);
    this.plates.get(WARDEN_ID)?.update({
      name: 'Cave Warden',
      hp: enc.warden.hp,
      maxHp: enc.warden.maxHp,
      block: enc.warden.block,
      active: activeId === WARDEN_ID,
      dead: wDead,
    });

    this.rollPanel.visible = enc.phase === 'roll';
    this.planPanel.visible = enc.phase === 'plan';
    this.confirmPanel.visible = enc.phase === 'confirm';
    this.resolvePanel.visible = enc.phase === 'resolve';
    this.rollPanel.setBusy(this.busy || enc.phase === 'intro');

    if (enc.phase === 'plan') this.planPanel.update(enc, this.deps.assets);
    if (enc.phase === 'confirm') this.confirmPanel.update(enc);
    if (enc.phase === 'resolve') {
      this.resolvePanel.update(enc);
      this.resolvePanel.setBusy(this.busy);
    }

    if (enc.phase === 'intro') {
      const idx = Math.min(enc.dialogueIndex, INTRO_LINES.length - 1);
      this.dialogue.show(INTRO_LINES[idx], enc.dialogueIndex >= INTRO_LINES.length - 1);
    } else {
      this.dialogue.hide();
    }

    if (enc.phase === 'done' && enc.result) {
      this.results.show(enc.result, enc.result === 'victory' ? VICTORY_LINES : DEFEAT_LINES);
      const key = `${enc.result}-${enc.round}`;
      if (this.resultsStungFor !== key) {
        this.resultsStungFor = key;
        if (enc.result === 'victory') audio.victory();
        else audio.defeat();
      }
    }
  }

  /** Sync health plates mid-animation (refresh() itself waits for the blow). */
  private refreshPlates(enc: EncounterState): void {
    const activeId =
      enc.phase === 'resolve' ? enc.resolveQueue[Math.max(0, enc.resolveCursor - 1)]?.actorId : undefined;
    for (const a of enc.acolytes) {
      this.plates.get(a.id)?.update({
        name: a.name,
        hp: a.hp,
        maxHp: a.maxHp,
        block: a.block,
        active: activeId === a.id,
        dead: a.hp <= 0,
      });
    }
    this.plates.get(WARDEN_ID)?.update({
      name: 'Cave Warden',
      hp: enc.warden.hp,
      maxHp: enc.warden.maxHp,
      block: enc.warden.block,
      active: activeId === WARDEN_ID,
      dead: enc.warden.hp <= 0,
    });
  }

  // --- roll ------------------------------------------------------------------

  private async handleRoll(): Promise<void> {
    if (this.busy) return;
    const enc = this.encounter();
    if (!enc || enc.phase !== 'roll') return;
    this.busy = true;
    this.rollPanel.setBusy(true);
    this.dispatch((e) => rollRound(e, systemRng));
    const after = this.encounter();
    if (after) {
      const dice = [
        ...after.acolytes
          .filter((a) => a.hp > 0 && a.dice)
          .flatMap((a) =>
            a.dice!.map((v) => ({ value: v, rim: classDef(a.classId).color, dark: false, side: 'left' as const })),
          ),
        ...after.warden.dice.map((v) => ({
          value: v,
          rim: COLORS.wardenAmber,
          dark: true,
          side: 'right' as const,
        })),
      ];
      await this.tray.throwAll(dice);
    }
    this.busy = false;
    this.refresh(this.deps.store.getState());
  }

  // --- resolution choreography -------------------------------------------------

  private async stepOnce(fast = false): Promise<void> {
    if (this.busy) return;
    const enc = this.encounter();
    if (!enc || enc.phase !== 'resolve') return;
    this.busy = true;
    this.resolvePanel.setBusy(true);
    const { enc: after, blow } = stepResolve(enc, systemRng);
    this.deps.store.update((s) => withEncounter(s, after));
    if (blow) await this.playBlow(blow, after, fast);
    // That was the last queued blow: roll the round over right away instead
    // of asking for one more Step press.
    const cur = this.encounter();
    if (cur && cur.phase === 'resolve' && cur.resolveCursor >= cur.resolveQueue.length) {
      const { enc: afterEnd } = stepResolve(cur, systemRng);
      this.deps.store.update((s) => withEncounter(s, afterEnd));
    }
    this.busy = false;
    this.refresh(this.deps.store.getState());
  }

  private async resolveAll(): Promise<void> {
    if (this.busy) return;
    // stepOnce guards on busy, but loop iterations chain after each blow.
    let guard = 0;
    for (;;) {
      const enc = this.encounter();
      if (!enc || enc.phase !== 'resolve' || enc.resolveCursor >= enc.resolveQueue.length) break;
      await this.stepOnce(true);
      guard += 1;
      if (guard > 64) break;
    }
  }

  private async playBlow(blow: BlowEvent, encAfter: EncounterState, fast: boolean): Promise<void> {
    const actor = this.fighters.get(blow.actorId);
    if (!actor) return;
    const targetId = blow.targetId === 'self' ? actor.id : (blow.targetId ?? null);
    const target = targetId ? this.fighters.get(targetId) : undefined;

    if (blow.skipped || !target) {
      const p = actor.chestPoint();
      spawnFloatingText(this.fxLayer, p.x, p.y - 40, 'has fallen…', 0x9a917f, 30);
      await delay(0.55);
      return;
    }

    const isWardenActor = blow.actorId === WARDEN_ID;
    const actorAcolyte = acolyteById(encAfter, blow.actorId);
    const cls = actorAcolyte ? classDef(actorAcolyte.classId) : null;
    const weapon = isWardenActor ? 'club' : cls!.attackFx === 'bolt' ? 'bolt' : cls!.attackFx === 'arrow' ? 'arrow' : cls!.attackFx === 'hammer' ? 'hammer' : 'slash';
    const accent = isWardenActor ? COLORS.wardenAmber : cls!.color;
    const ranged = weapon === 'bolt' || weapon === 'arrow';

    let speed = fast ? 1.3 : 1;
    if (blow.actionId === 'reckless') speed *= 1.4;
    if (blow.actionId === 'guard' || blow.fallback === 'Brace') speed *= 0.62;
    if (blow.actionId === 'hymn') speed *= 0.78;
    if (blow.actionId === 'judgment') speed *= 0.85;

    const gap = Math.abs(target.x - actor.x);
    // a determined step toward the foe — capped so the attacker never
    // lands on top of the ally standing next to them
    const maxLunge = isWardenActor ? 160 : 110;
    const lunge = ranged || blow.actionId === 'hymn' || blow.actionId === 'guard' || blow.fallback === 'Brace'
      ? 0
      : Math.max(40, Math.min(gap * 0.3, maxLunge));

    audio.swing(weapon);

    let impactDone: Promise<void> | null = null;
    const onImpact = () => {
      if (ranged) {
        // the cast/shot leaves the weapon now and lands after the flight
        const from = actor.weaponTip();
        const to = target.chestPoint();
        impactDone = (async () => {
          await playProjectile(this.fxLayer, from.x, from.y, to.x, to.y, weapon === 'bolt' ? 'bolt' : 'arrow', accent);
          this.landImpact(blow, actor, target, weapon, accent);
        })();
      } else {
        this.landImpact(blow, actor, target, weapon, accent);
      }
    };

    await actor.playAttack({ lunge, speed, onImpact });
    if (impactDone) await impactDone;

    // Sync dead/guard visuals + plates from the committed state.
    for (const a of encAfter.acolytes) {
      const f = this.fighters.get(a.id);
      if (f && f.isDead !== a.hp <= 0) f.setDead(a.hp <= 0);
      f?.setGuarding(a.block > 0 && a.hp > 0);
    }
    const wF = this.fighters.get(WARDEN_ID);
    if (wF && wF.isDead !== encAfter.warden.hp <= 0) {
      wF.setDead(encAfter.warden.hp <= 0);
      if (encAfter.warden.hp <= 0) {
        const p = wF.chestPoint();
        void playDustBurst(this.fxLayer, wF.x, wF.y, 220);
        void playImpactSparks(this.fxLayer, p.x, p.y, COLORS.wardenAmber, 26);
      }
    }
    wF?.setGuarding(encAfter.warden.block > 0 && encAfter.warden.hp > 0);
    // plates refresh with the scene refresh that follows the blow
  }

  /** Impact moment: FX, sound, floating numbers, plate sync. */
  private landImpact(
    blow: BlowEvent,
    actor: Fighter,
    target: Fighter,
    weapon: 'slash' | 'bolt' | 'arrow' | 'hammer' | 'club',
    accent: number,
  ): void {
    const enc = this.encounter();
    const chest = target.chestPoint();

    if (blow.actionId === 'hymn') {
      void playHealMotes(this.fxLayer, actor.x, actor.y - actor.spriteHeight * 0.3, 0x8fe89a);
      audio.heal();
      spawnFloatingText(this.fxLayer, chest.x, chest.y - 30, `+${blow.heal}`, COLORS.heal, 40);
      return;
    }
    if (blow.actionId === 'guard' || blow.fallback === 'Brace') {
      void playWardFlash(this.fxLayer, actor.x, actor.y, accent, actor.spriteHeight * 0.5);
      audio.guard();
      spawnFloatingText(this.fxLayer, chest.x, chest.y - 30, blow.fallback === 'Brace' ? 'Brace!' : 'Guarded', 0x9db8cc, 36);
      return;
    }
    if (blow.actionId === 'judgment') {
      void playHolyBeam(this.fxLayer, target.x, target.y);
      audio.judgment();
      void playImpactSparks(this.fxLayer, chest.x, chest.y, 0xffe9a8, 20);
    } else if (weapon === 'slash') {
      void playSlashArc(this.fxLayer, chest.x, chest.y, accent, actor.facing);
      void playImpactSparks(this.fxLayer, chest.x, chest.y, 0xffd9a0, 16);
    } else if (weapon === 'hammer') {
      void playSlashArc(this.fxLayer, chest.x, chest.y, 0xffd98a, actor.facing);
      void playDustBurst(this.fxLayer, target.x, target.y, 110);
      void playImpactSparks(this.fxLayer, chest.x, chest.y, 0xffe2ae, 18);
    } else if (weapon === 'club') {
      void playDustBurst(this.fxLayer, target.x, target.y, 170);
      void playImpactSparks(this.fxLayer, chest.x, chest.y, COLORS.wardenAmber, 20);
      shake(this.fightersLayer, 7, 0.3);
    } else {
      void playImpactSparks(this.fxLayer, chest.x, chest.y, accent, 18);
    }

    target.flashHit();
    target.recoil();
    audio.hit(weapon, blow.damage === 0 && blow.blocked > 0);

    const onWarden = target.id === WARDEN_ID;
    if (blow.damage > 0) {
      spawnFloatingText(
        this.fxLayer,
        chest.x,
        chest.y - 46,
        `-${blow.damage}`,
        onWarden ? 0xffe9a8 : 0xff7a6a,
        48,
      );
    } else if (blow.blocked > 0) {
      spawnFloatingText(this.fxLayer, chest.x, chest.y - 46, `blocked ${blow.blocked}`, 0x9db8cc, 32);
    }
    if (blow.selfCost > 0) {
      const ap = actor.chestPoint();
      spawnFloatingText(this.fxLayer, ap.x - actor.facing * 30, ap.y - 70, `-${blow.selfCost}`, 0xff7a4d, 32);
    }
    if (enc) this.refreshPlates(enc);
  }

  // --- scene interface -------------------------------------------------------

  pressPrimary(): boolean {
    const enc = this.encounter();
    if (!enc || this.busy) return false;
    if (enc.phase === 'intro') {
      this.dispatch((e) => advanceDialogue(e));
      return true;
    }
    if (enc.phase === 'done') {
      this.results.onContinue?.();
      return true;
    }
    if (enc.phase === 'roll') {
      void this.handleRoll();
      return true;
    }
    if (enc.phase === 'plan') {
      // gold button = Lock, when enabled
      const lock = this.planPanel.lock;
      if (!lock.isEnabled) return false;
      lock.press();
      return true;
    }
    if (enc.phase === 'confirm') {
      this.confirmPanel.begin.press();
      return true;
    }
    if (enc.phase === 'resolve') {
      void this.stepOnce();
      return true;
    }
    return false;
  }

  onCardKey(n: number): boolean {
    const enc = this.encounter();
    if (!enc || enc.phase !== 'plan' || !this.planPanel.visible) return false;
    return this.planPanel.pressCardKey(n);
  }

  toggleLog(): boolean {
    this.logPanel.visible = !this.logPanel.visible;
    return true;
  }

  destroy(): void {
    this.deps.ticker.remove(this.onTick);
    this.backdrop.dispose();
    this.fighters.forEach((f) => f.dispose());
    dispose(this.container);
  }
}
