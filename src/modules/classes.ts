import { CONFIG } from './config';
import type { ClassId } from './types';

/** How an attack reads on screen: melee lunge, flying bolt, flying arrow… */
export type AttackFx = 'slash' | 'bolt' | 'arrow' | 'hammer';

export interface ClassDef {
  id: ClassId;
  title: string;
  epithet: string;
  traitName: string;
  traitText: string;
  /** Rim/accent colour for dice, plates and cards. */
  color: number;
  /** Fighter sprite height in design pixels. */
  height: number;
  attackFx: AttackFx;
  melee: boolean;
  // --- mechanical stand-ins (this class's trait, in one number each) ---
  strikeBonus: number;
  guardBonus: number;
  hymnHeal: number;
  recklessCost: number;
  judgmentMin: number;
  defaultName: string;
}

/** Roster slot i always brings CLASS_ORDER[i]: four distinct player types. */
export const CLASS_ORDER: ClassId[] = ['knight', 'arcanist', 'scout', 'cleric'];

export const CLASSES: Record<ClassId, ClassDef> = {
  knight: {
    id: 'knight',
    title: 'Blade Knight',
    epithet: 'Sword and shield of the drowned nave',
    traitName: 'Oathbound Blade',
    traitText: `Strike deals die + 2.`,
    color: 0xc23b3b,
    height: 300,
    attackFx: 'slash',
    melee: true,
    strikeBonus: 2,
    guardBonus: 0,
    hymnHeal: CONFIG.hymnHeal,
    recklessCost: CONFIG.recklessCost,
    judgmentMin: CONFIG.judgmentMin,
    defaultName: 'Mira',
  },
  arcanist: {
    id: 'arcanist',
    title: 'Arcanist',
    epithet: 'Keeper of the violet crystal',
    traitName: 'Deep Focus',
    traitText: `Judgment needs a ${CONFIG.judgmentMin - 1}+ die.`,
    color: 0x9b59d6,
    height: 305,
    attackFx: 'bolt',
    melee: false,
    strikeBonus: 0,
    guardBonus: 3,
    hymnHeal: CONFIG.hymnHeal,
    recklessCost: CONFIG.recklessCost,
    judgmentMin: CONFIG.judgmentMin - 1,
    defaultName: 'Theo',
  },
  scout: {
    id: 'scout',
    title: 'Lantern Scout',
    epithet: 'Eyes of the cave, bolt at the ready',
    traitName: 'Lanternswift',
    traitText: `Reckless costs only 4 health.`,
    color: 0x2fa39b,
    height: 295,
    attackFx: 'arrow',
    melee: false,
    strikeBonus: 0,
    guardBonus: 0,
    hymnHeal: CONFIG.hymnHeal,
    recklessCost: 4,
    judgmentMin: CONFIG.judgmentMin,
    defaultName: 'Sable',
  },
  cleric: {
    id: 'cleric',
    title: 'Reliquary Cleric',
    epithet: 'Hammer of the white vestments',
    traitName: 'Reliquary',
    traitText: `Hymn restores 10 health.`,
    color: 0xe0a93e,
    height: 300,
    attackFx: 'hammer',
    melee: true,
    strikeBonus: 0,
    guardBonus: 0,
    hymnHeal: 10,
    recklessCost: CONFIG.recklessCost,
    judgmentMin: CONFIG.judgmentMin,
    defaultName: 'Odile',
  },
};

export function classDef(id: ClassId): ClassDef {
  return CLASSES[id];
}
