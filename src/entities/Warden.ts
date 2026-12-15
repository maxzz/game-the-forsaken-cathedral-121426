import { Fighter, type FighterOpts } from './Fighter';
import { COLORS } from '../game/theme';

/** The opponent: the colossal stone-and-crystal Cave Warden, facing left. */
export class Warden extends Fighter {
  constructor(opts: Pick<FighterOpts, 'idleFrames' | 'attackFrames'>) {
    super({ ...opts, id: 'warden', facing: -1, height: 468, accent: COLORS.wardenAmber });
  }
}
