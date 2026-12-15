import { classDef } from '../../modules/classes';
import { Fighter, type FighterOpts } from '../Fighter';

/** Player type 4: white-and-gold priest with war hammer and reliquary. */
export class ReliquaryCleric extends Fighter {
  constructor(opts: Pick<FighterOpts, 'idleFrames' | 'attackFrames'>) {
    super({ ...opts, id: 'cleric', facing: 1, height: classDef('cleric').height, accent: classDef('cleric').color });
  }
}
