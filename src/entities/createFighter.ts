import { AnimatedSprite, type Texture } from 'pixi.js';
import { framesFor, type LoadedAssets } from '../game/assets';
import type { ClassId } from '../modules/types';
import { Fighter } from './Fighter';
import { Warden } from './Warden';
import { BladeKnight } from './heroes/BladeKnight';
import { Arcanist } from './heroes/Arcanist';
import { LanternScout } from './heroes/LanternScout';
import { ReliquaryCleric } from './heroes/ReliquaryCleric';

function frames(assets: LoadedAssets, id: string): { idleFrames: Texture[]; attackFrames: Texture[] } {
  return {
    idleFrames: framesFor(assets, id, 'idle'),
    attackFrames: framesFor(assets, id, 'attack'),
  };
}

/** One hero of the requested class type, built from its Higgsfield sheets. */
export function createHero(classId: ClassId, assets: LoadedAssets): Fighter {
  const f = frames(assets, classId);
  switch (classId) {
    case 'knight':
      return new BladeKnight(f);
    case 'arcanist':
      return new Arcanist(f);
    case 'scout':
      return new LanternScout(f);
    case 'cleric':
      return new ReliquaryCleric(f);
  }
}

export function createWarden(assets: LoadedAssets): Warden {
  return new Warden(frames(assets, 'warden'));
}

/** Looping idle sprite for roster rows and panel banners. */
export function createPortrait(fighterId: string, assets: LoadedAssets, height: number): AnimatedSprite {
  const frames = framesFor(assets, fighterId, 'idle');
  const sprite = new AnimatedSprite(frames);
  sprite.anchor.set(0.5, 1);
  const frameH = frames[0]?.orig.height || 512;
  sprite.scale.set(height / frameH);
  sprite.animationSpeed = 0.055;
  sprite.loop = true;
  sprite.play();
  return sprite;
}
