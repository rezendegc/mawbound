import type { LeechDef } from './enemies';
import type { SetPieceStep } from './setpiece-types';

/** Times in seconds, distances in px. */
export const SETPIECE = {
  /** Bullets clear, the camera moves, the keys are shown. */
  intro: 1,
  /** The result is shown and the boss returns before control does. */
  outro: 0.7,
  /** px/s of catching up, per px of distance. */
  cameraSpeed: 6,
};

export const LANES = {
  stepTime: 0.08,
  /** An early press waits this long for the current step to end. */
  buffer: 0.1,
  /** A beat counts from this long before it to this long after it. */
  window: 0.1,
  dashWindow: 0.12,
  /** Between dashes, so mashing does not work. */
  dashRest: 0.3,
  /** Beats of music before the first line, and after a pause. */
  countIn: 4,
  /** Safe beats after a hit. */
  safeBeats: 4,
  goldFocus: 10,
  goldDamage: 10,
  stun: 3,
  start: 2,
  /** A chart that turns: beats before the new part at which the squares start to move, and seconds it takes. */
  turnEarly: 0.5,
  turnTime: 0.5,
  /** `visible` is how many beats ahead notes appear; they cover `fall` px in that time. */
  row: { spacing: 34, size: 30, y: 82, fall: 160, visible: 4, boss: { x: 0, y: -94 } },
  cross: { spacing: 36, size: 30, y: 6, fall: 72, visible: 3, boss: { x: -120, y: -72 } },
  /** Hz, by square. Any order of these sounds right over the loops. */
  notes: { row: [220, 261.63, 293.66, 329.63, 392], cross: [261.63, 392, 293.66, 220, 329.63] },
  musicVolume: 0.5,
};

export const CAGE = {
  /** Bar per press, and lost per second: 5 presses per second fill it in 2.5 s. */
  gain: 0.13,
  drain: 0.25,
  /** Until the heavy attack lands. */
  time: 3.2,
  /** Free this long before it lands is perfect. */
  spare: 1,
  damage: 1,
  flight: 0.8,
  radius: 16,
};

export const LEECHES = {
  /** Share of the boss's health it can regain per set. */
  cap: 0.1,
  stun: 2,
  /** Leeches still alive after this let go. */
  time: 20,
  def: {
    id: 'crow', name: 'LEECH', radius: 7, health: 40, push: 0.5,
    orbit: 62, turn: 35, speed: 60, delay: 1.5,
    steps: [
      { do: 'telegraph', shape: 'cone', time: 0.7, spread: 30 },
      { do: 'fan', count: 2, spread: 30, speed: 70 },
      { do: 'open', time: 1.8 },
    ],
  } satisfies LeechDef,
};

export const CHASE = {
  time: 15,
  /** px/s the belt carries the player towards the crusher. Walking is 90. */
  belt: 26,
  /** px/s of the crates, which ride the belt. */
  crate: 60,
  /** Seconds between two rows of crates, their width, the opening in each, and how far it moves at most. */
  every: 1.5,
  width: 16,
  gap: 72,
  shift: 64,
  /** Width of the crusher, from the left wall. */
  crusher: 36,
  damage: 1,
  /** Where the player is put at the start and after being crushed, from the left wall. */
  start: 200,
  stun: 3,
};

export const MIRROR = {
  /** Tiles per half. */
  cols: 4,
  rows: 4,
  /** Share of the tiles that burst on both halves; the rest burst on one of them. */
  both: 0.2,
  volleys: 8,
  telegraph: 1.25,
  flash: 0.2,
  /** Between two volleys. The next clean place is one tile away: 56 px at most, 0.62 s of walking. */
  every: 1.7,
  damage: 1,
  /** This many hits fail it. None is perfect. */
  fail: 3,
  stun: 3,
};

export const SEQUENCE = {
  cols: 6,
  rows: 4,
  /** Seconds each tile is lit, and between the last one and the first burst. */
  show: 0.5,
  lead: 1.2,
  /** Between two bursts. The next tile is a neighbor: 69 px at most, 0.77 s of walking, less from its edge. */
  every: 1.15,
  flash: 0.2,
  /** After the last burst of a round. */
  rest: 0.5,
  damage: 1,
  /** This many hits fail it. None is perfect. */
  fail: 3,
  stun: 3,
};

export const RALLY = {
  /** Before the first throw. */
  windup: 0.6,
  /** Seconds each flight takes: one entry per return needed. */
  flights: [1.5, 1.35, 1.2, 1.1, 1],
  /** A press parries for this long, then not again for `rest`, so mashing does not work. */
  window: 0.22,
  rest: 0.6,
  /** A press this long after the touch still counts. */
  late: 0.05,
  damage: 1,
  stun: 3,
  /** Where the player stands, from the bottom wall. */
  stand: 28,
};

export interface SetPiecePractice {
  id: string;
  row: string;
  label: string;
  step: SetPieceStep;
}

export const SETPIECE_PRACTICE: readonly SetPiecePractice[] = [
  { id: 'lanes-easy', row: 'LANES', label: 'EASY', step: { do: 'setpiece', id: 'lanes', chart: 'easy' } },
  { id: 'lanes-medium', row: 'LANES', label: 'MED', step: { do: 'setpiece', id: 'lanes', chart: 'medium' } },
  { id: 'lanes-hard', row: 'LANES', label: 'HARD', step: { do: 'setpiece', id: 'lanes', chart: 'hard' } },
  { id: 'cage-grab', row: 'CAGE', label: 'GRAB', step: { do: 'setpiece', id: 'cage', how: 'grab' } },
  { id: 'cage-thrown', row: 'CAGE', label: 'THROWN', step: { do: 'setpiece', id: 'cage', how: 'thrown' } },
  { id: 'lanes-intro', row: 'MINE', label: 'INTRO', step: { do: 'setpiece', id: 'lanes', chart: 'mineIntro' } },
  { id: 'lanes-lantern', row: 'MINE', label: 'BOSS', step: { do: 'setpiece', id: 'lanes', chart: 'lantern' } },
  { id: 'lanes-chapel', row: 'CHAPEL', label: 'INTRO', step: { do: 'setpiece', id: 'lanes', chart: 'chapelIntro' } },
  { id: 'lanes-clock-row', row: 'CHAPEL', label: 'ROW', step: { do: 'setpiece', id: 'lanes', chart: 'metronomeRow' } },
  { id: 'lanes-clock-cross', row: 'CHAPEL', label: 'CROSS', step: { do: 'setpiece', id: 'lanes', chart: 'metronomeCross' } },
  { id: 'lanes-shadow', row: 'SHADOW', label: 'BOSS', step: { do: 'setpiece', id: 'lanes', chart: 'shadowRow' } },
  { id: 'lanes-vael', row: 'VAEL', label: 'SONG', step: { do: 'setpiece', id: 'lanes', chart: 'vael' } },
  { id: 'sequence', row: 'VAEL', label: 'TILES', step: { do: 'setpiece', id: 'sequence', tiles: [4, 6] } },
  { id: 'chase', row: 'CHASE', label: 'RUN', step: { do: 'setpiece', id: 'chase' } },
  { id: 'mirror', row: 'MIRROR', label: 'PLAY', step: { do: 'setpiece', id: 'mirror' } },
  { id: 'rally', row: 'RALLY', label: 'PLAY', step: { do: 'setpiece', id: 'rally' } },
  { id: 'leeches-2', row: 'LEECHES', label: 'TWO', step: { do: 'setpiece', id: 'leeches', count: 2 } },
  { id: 'leeches-4', row: 'LEECHES', label: 'FOUR', step: { do: 'setpiece', id: 'leeches', count: 4 } },
];
