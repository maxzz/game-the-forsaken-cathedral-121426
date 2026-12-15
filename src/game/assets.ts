import { Assets, Spritesheet, Texture } from 'pixi.js';
import { CLASS_ORDER } from '../modules/classes';

/**
 * Asset loading. Everything art-shaped ships as WebP in public/assets:
 * the cave-cathedral background, stone texture, emblem, and per-fighter
 * idle/attack atlases (16 frames each, TexturePacker JSON hash) sliced
 * from the generated sheets by scripts/slice_sprites.py.
 */

export const FIGHTER_IDS = [...CLASS_ORDER, 'warden'] as const;
export type FighterAssetId = (typeof FIGHTER_IDS)[number];
export type AnimKind = 'idle' | 'attack';

export interface LoadedAssets {
  background: Texture;
  stone: Texture;
  emblem: Texture;
  /** `${fighterId}_${anim}` -> frames in time order. */
  sheets: Map<string, Texture[]>;
}

const BASE = import.meta.env.BASE_URL || '/';
const url = (p: string) => `${BASE}${p.replace(/^\//, '')}`;

function frameTextures(sheet: Spritesheet, prefix: string): Texture[] {
  const names = Object.keys(sheet.textures)
    .filter((n) => n.startsWith(prefix))
    .sort();
  return names.map((n) => sheet.textures[n]);
}

async function loadAtlas(fighterId: string, anim: AnimKind): Promise<Texture[]> {
  const alias = `${fighterId}_${anim}`;
  const jsonUrl = url(`assets/characters/${fighterId}/${fighterId}_${anim}_atlas.json`);
  const texUrl = url(`assets/characters/${fighterId}/${fighterId}_${anim}_atlas.webp`);
  const [data, texture] = await Promise.all([
    fetch(jsonUrl).then((r) => r.json()),
    Assets.load<Texture>({ alias, src: texUrl }),
  ]);
  const sheet = new Spritesheet(texture, data);
  await sheet.parse();
  return frameTextures(sheet, `${fighterId}_${anim}`);
}

export async function loadAllAssets(
  onProgress?: (label: string, fraction: number) => void,
): Promise<LoadedAssets> {
  const sheets = new Map<string, Texture[]>();
  const jobs: { key: string; run: () => Promise<Texture[]> }[] = [];
  for (const id of FIGHTER_IDS) {
    for (const anim of ['idle', 'attack'] as AnimKind[]) {
      jobs.push({ key: `${id}_${anim}`, run: () => loadAtlas(id, anim) });
    }
  }

  const total = jobs.length + 3;
  let done = 0;
  const tick = (label: string) => {
    done += 1;
    onProgress?.(label, done / total);
  };

  const [background, stone, emblem] = await Promise.all([
    Assets.load<Texture>({ alias: 'cave_bg', src: url('assets/environment/cave_cathedral.webp') }).then((t) => (tick('the cave'), t)),
    Assets.load<Texture>({ alias: 'stone_tex', src: url('assets/environment/stone_texture.webp') }).then((t) => (tick('stone'), t)),
    Assets.load<Texture>({ alias: 'emblem', src: url('assets/ui/emblem.webp') }).then((t) => (tick('emblem'), t)),
  ]);

  await Promise.all(
    jobs.map(async (job) => {
      const frames = await job.run();
      sheets.set(job.key, frames);
      tick(job.key);
    }),
  );

  return { background, stone, emblem, sheets };
}

export function framesFor(assets: LoadedAssets, fighterId: string, anim: AnimKind): Texture[] {
  const frames = assets.sheets.get(`${fighterId}_${anim}`);
  if (!frames || frames.length === 0) {
    throw new Error(`missing sprite frames for ${fighterId}_${anim}`);
  }
  return frames;
}
