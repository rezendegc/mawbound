import { Chase } from '../../core/setpieces/chase';
import { Cage } from '../../core/setpieces/cage';
import { Lanes } from '../../core/setpieces/lanes';
import { Leeches } from '../../core/setpieces/leeches';
import { Mirror } from '../../core/setpieces/mirror';
import { Rally } from '../../core/setpieces/rally';
import { Sequence } from '../../core/setpieces/sequence';
import type { SetPieceWorld } from '../../core/setpieces/setpiece';
import { CHARTS } from '../../data/charts';
import { LOOPS } from '../../data/loops';
import { ASSISTS } from '../../data/options';
import { settings } from '../settings';
import type { ChartDef, SetPieceStep } from '../../data/setpiece-types';
import { LoopPlayer } from '../LoopPlayer';
import { CageView } from './CageView';
import { ChaseView } from './ChaseView';
import { LanesView } from './LanesView';
import { LeechesView } from './LeechesView';
import { MirrorView } from './MirrorView';
import { RallyView } from './RallyView';
import { SequenceView } from './SequenceView';
import type { ActiveSetPiece, Stage } from './view';

/** Builds a set piece from its boss step. A new one adds a case here, its logic in core and its view next to this file. */
export function createSetPiece(step: SetPieceStep, world: SetPieceWorld, stage: Stage, seed: number): ActiveSetPiece {
  switch (step.id) {
    case 'lanes': {
      const chart: ChartDef = CHARTS[step.chart];
      // Game speed slows the song with the chart.
      const tempo = (step.tempo ?? 1) * settings.current.speed / 100;
      const music = new LoopPlayer(stage.scene, { ...LOOPS[chart.bpm], bpm: chart.bpm * tempo });
      const piece = new Lanes(world, chart, music, tempo, settings.current.wideLanes ? ASSISTS.wideLanes : 1);
      return {
        piece, view: new LanesView(piece, stage), steps: true,
        keys: chart.layout === 'row' && !chart.turns ? ['{left}', '{right}', '{dash}'] : ['{up}', '{left}', '{down}', '{right}', '{dash}'],
        hint: 'ONE PRESS IS ONE SQUARE - TAKE GOLD - DASH ON STRIPES',
        mute: () => { music.muted = true; },
      };
    }
    case 'cage': {
      const piece = new Cage(world, step.how);
      return {
        piece, view: new CageView(piece, stage), steps: true, keys: ['{left}', '{right}'],
        hint: `${step.how === 'thrown' ? 'LEAVE THE CIRCLE - IF CAUGHT ' : ''}${
          settings.current.cageHold ? 'HOLD {left} OR {right}' : 'PRESS {left} AND {right} IN TURN'}`,
      };
    }
    case 'chase': {
      const piece = new Chase(world, seed);
      return {
        piece, view: new ChaseView(piece, stage, world.bounds), keys: ['{up}', '{left}', '{down}', '{right}'],
        hint: 'STAY AHEAD OF THE CRUSHER - GO THROUGH THE GAPS',
      };
    }
    case 'mirror': {
      const piece = new Mirror(world, seed);
      return {
        piece, view: new MirrorView(piece, stage, world.bounds), keys: ['{up}', '{left}', '{down}', '{right}'],
        hint: 'YOUR REFLECTION MOVES WITH YOU - KEEP BOTH OFF THE RED',
      };
    }
    case 'rally': {
      const piece = new Rally(world);
      return {
        piece, view: new RallyView(piece, stage), keys: ['{parry}'],
        hint: '{parry} AS THE RING CLOSES - SEND IT BACK',
      };
    }
    case 'sequence': {
      const piece = new Sequence(world, seed, step.tiles);
      return {
        piece, view: new SequenceView(piece, stage, world.bounds), keys: ['{up}', '{left}', '{down}', '{right}'],
        hint: 'REMEMBER THE TILES - STAND ON EACH AS THE FLOOR BURSTS',
      };
    }
    case 'leeches': {
      const piece = new Leeches(world, step.count, seed, step.look);
      return { piece, view: new LeechesView(piece, stage), keys: [], hint: 'KILL THE LEECHES - DO NOT HIT THE BOSS' };
    }
  }
}
