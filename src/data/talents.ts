/** Proposed talents. Data only: nothing in the game reads their effects yet. */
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
    ['cutter', 'CUTTER', 'Swings pop small bullets in front of you'],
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
    ['short', 'SHORT HOP', 'Tap dash for a shorter, quicker step'],
    ['graze', 'NEAR MISS', 'Graze range is wider'],
    ['streak', 'STREAK', 'Grazes in a row give more Focus'],
    ['wake', 'WAKE', 'Dashing through a bullet leaves a mark you can see'],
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
    ['aimed', 'AIMED BURST', 'Burst can be a cone towards your aim'],
    ['sight', 'FAR SIGHT', 'Telegraphs you aim at are brighter'],
    ['spark', 'SPARK', 'A full Focus meter sends one spark on your next swing', 0.002],
    ['drain', 'SIPHON', 'Ranged hits give Focus'],
    ['echo', 'ECHO', 'Burst clears again a moment later, smaller', 0.002],
  ]),
];
