import { classDef } from '../../modules/classes';
import { Fighter, type FighterOpts } from '../Fighter';

/** Player type 3: teal hooded ranger with crossbow and lantern. */
export class LanternScout extends Fighter {
  constructor(opts: Pick<FighterOpts, 'idleFrames' | 'attackFrames'>) {
    super({ ...opts, id: 'scout', facing: 1, height: classDef('scout').height, accent: classDef('scout').color });
  }
}
