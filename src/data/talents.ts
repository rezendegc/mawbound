/** The talents: what the yard sells for talent points, and the numbers behind them. */
export type Branch = 'edge' | 'drift' | 'arcana';

export interface TalentDef {
  id: string;
  branch: Branch;
  name: string;
  text: string;
  /** Average DPS it adds. All talents together: at most 0.02. */
  dps?: number;
}

const branch = (id: Branch, list: readonly [string, string, string, number?][]): TalentDef[] =>
  list.map(([key, name, text, dps]) => ({ id: `${id}.${key}`, branch: id, name, text, ...(dps ? { dps } : {}) }));

export const TALENTS: readonly TalentDef[] = [
  ...branch('edge', [
    ['lunge', 'LUNGE', 'The first swing after a dash reaches further', 0.002],
    ['cleave', 'CLEAVE', 'The last swing of a combo is wider'],
    ['cutter', 'CUTTER', 'Now and then a swing pops small bullets ahead'],
    ['shove', 'SHOVE', 'Combo finishers push enemies further'],
    ['opener', 'OPENER', 'The first hit on a resting boss hits harder', 0.004],
    ['footwork', 'FOOTWORK', 'Swinging slows you less'],
    ['hungry', 'HUNGRY BLADE', 'Close hits give more Focus'],
    ['riposte', 'RIPOSTE', 'A swing right after a graze is faster', 0.002],
    ['reach', 'LONG HANDLE', 'Slightly longer reach, slightly narrower arc'],
    ['flurry', 'FLURRY', 'Full Focus adds a third dagger swing', 0.002],
  ]),
  ...branch('drift', [
    ['cancel', 'FLOW', 'A dash keeps your combo step'],
    ['far', 'LONG STEP', 'Dash goes further'],
    ['short', 'SHORT HOP', 'Dash is shorter and recharges sooner'],
    ['graze', 'NEAR MISS', 'Graze range is wider'],
    ['streak', 'STREAK', 'Grazes in a row give more Focus'],
    ['wake', 'WAKE', 'A graze while dashing gives extra Focus'],
    ['return', 'RECOIL', 'Grazing while dashing shortens the next recharge'],
    ['chase', 'CHASE', 'Move faster for a moment after a graze'],
    ['pivot', 'PIVOT', 'Choose dash direction by aim even while moving'],
    ['slip', 'SLIPSTREAM', 'A dash towards a boss readies a swing', 0.002],
  ]),
  ...branch('arcana', [
    ['wide', 'WIDE BURST', 'Burst clears a larger circle'],
    ['cheap', 'THRIFT', 'Burst costs less Focus and clears less'],
    ['bolt', 'BOLT', 'Burst fires a shot at the nearest enemy', 0.004],
    ['hold', 'RESERVE', 'Focus above full is kept for the next Burst'],
    ['gather', 'GATHER', 'Cleared bullets give a little Focus'],
    ['aimed', 'AIMED BURST', 'Burst is a long cone towards your aim'],
    ['sight', 'FAR SIGHT', 'Telegraphs you aim at are brighter'],
    ['spark', 'SPARK', 'A full Focus meter sends one spark on your next swing', 0.002],
    ['drain', 'SIPHON', 'Ranged hits give Focus'],
    ['echo', 'ECHO', 'Burst clears again a moment later, smaller', 0.002],
  ]),
];

/** What each talent does. px, seconds, or a factor, as the name says. */
export const TALENT = {
  lunge: { reach: 1.25 },
  cleave: { arc: 1.35 },
  cutter: { reach: 26, max: 2, every: 1.5 },
  shove: { knockback: 2 },
  opener: { damage: 1.5 },
  /** Share of the slowing that is left. */
  footwork: { slow: 0.5 },
  hungry: { closeHit: 1.5 },
  riposte: { window: 0.6, speed: 1.3 },
  reach: { reach: 1.08, arc: 0.9 },
  flurry: { arc: 2, weight: 1.15 },
  /** Seconds after a dash in which the combo is not lost. */
  cancel: { hold: 1.2 },
  far: { distance: 14 },
  short: { distance: -18, cooldown: -0.15 },
  graze: { range: 4 },
  streak: { gap: 1, from: 3, focus: 1.5 },
  wake: { focus: 4 },
  return: { seconds: 0.25 },
  chase: { time: 0.6, speed: 1.2 },
  /** A dash within this many radians of a target readies a swing with this much faster windup. */
  slip: { angle: 0.6, windup: 4, time: 0.5 },
  wide: { radius: 10 },
  cheap: { cost: -25, radius: -10 },
  /** Damage in seconds of the weapon's attacks. */
  bolt: { damage: 0.25, speed: 320, range: 300 },
  hold: { focus: 30 },
  gather: { focus: 0.5, max: 20 },
  aimed: { reach: 1.8, arc: 100 },
  sight: { length: 220, step: 20 },
  spark: { damage: 0.15, speed: 320, range: 300 },
  drain: { focus: 1.5 },
  echo: { delay: 0.5, radius: 0.6 },
};
