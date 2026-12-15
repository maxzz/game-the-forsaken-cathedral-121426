import { classDef } from '../../modules/classes';
import { Fighter, type FighterOpts } from '../Fighter';

/** Player type 2: violet-robed mage. Casts from range; bolt projectile. */
export class Arcanist extends Fighter {
  constructor(opts: Pick<FighterOpts, 'idleFrames' | 'attackFrames'>) {
    super({ ...opts, id: 'arcanist', facing: 1, height: classDef('arcanist').height, accent: classDef('arcanist').color });
  }
}
