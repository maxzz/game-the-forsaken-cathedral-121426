import { classDef } from '../../modules/classes';
import { Fighter, type FighterOpts } from '../Fighter';

/** Player type 1: crimson sword-and-shield knight. Melee lunge + slash. */
export class BladeKnight extends Fighter {
  constructor(opts: Pick<FighterOpts, 'idleFrames' | 'attackFrames'>) {
    super({ ...opts, id: 'knight', facing: 1, height: classDef('knight').height, accent: classDef('knight').color });
  }
}
