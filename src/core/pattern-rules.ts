import type { Step } from '../data/pattern-types';
import { isArea, isProjectile } from './runner';

export interface PatternLimits {
  /** Shortest telegraph in seconds. */
  telegraph: number;
  /** px/s */
  bulletSpeed: number;
  opening: { min: number; max: number };
  dash: { cooldown: number; distance: number };
}

const GROUND = new Set<Step['do']>(['footfall', 'eruption', 'safezone', 'checker', 'crack', 'shockwave', 'mirrors']);

/** Checks a list of steps against the fairness rules that need no simulation. Returns what is wrong. */
export function patternProblems(steps: readonly Step[], limits: PatternLimits): string[] {
  const problems = stepProblems(steps, limits);
  if (steps.at(-1)?.do !== 'open') problems.push('does not end in an opening');
  return problems;
}

function stepProblems(steps: readonly Step[], limits: PatternLimits): string[] {
  const problems: string[] = [];
  let warned = 0;
  for (const step of steps) {
    if (step.do === 'telegraph') {
      warned = step.time;
    } else if (step.do === 'open') {
      if (step.time < limits.opening.min || step.time > limits.opening.max) problems.push(`open: ${step.time} s`);
    } else if (step.do === 'custom') {
      if (step.telegraph < limits.telegraph) problems.push(`${step.id}: telegraph of ${step.telegraph} s`);
    } else if (step.do === 'together') {
      problems.push(...step.tracks.flatMap((track) => stepProblems(track, limits)), ...mixProblems(step.tracks));
    } else if (isProjectile(step)) {
      if (warned < limits.telegraph) problems.push(`${step.do}: telegraph of ${warned} s before it`);
      if (step.speed > limits.bulletSpeed) problems.push(`${step.do}: speed ${step.speed}`);
      if (step.do === 'split' && step.intoSpeed > limits.bulletSpeed) problems.push(`split: speed ${step.intoSpeed}`);
      warned = 0;
    } else if (isArea(step)) {
      if (step.telegraph < limits.telegraph) problems.push(`${step.do}: telegraph of ${step.telegraph} s`);
      if (step.do === 'surge' || step.do === 'shockwave') {
        // The first dash moves the player towards the next one, so it arrives earlier.
        const rest = (step.every ?? 0) - limits.dash.distance / step.speed;
        if ((step.repeat ?? 1) > 1 && rest < limits.dash.cooldown) {
          problems.push(`${step.do}: two dashes needed within the cooldown`);
        }
      }
    }
  }
  return problems;
}

/** "Rules for combining" in docs/design/mechanics.md. */
function mixProblems(tracks: readonly (readonly Step[])[]): string[] {
  const problems: string[] = [];
  const kinds = {
    projectile: (s: Step) => isProjectile(s),
    ground: (s: Step) => GROUND.has(s.do),
    big: (s: Step) => isArea(s) && !GROUND.has(s.do),
    dash: (s: Step) => s.do === 'surge' || s.do === 'shockwave',
  };
  for (const [kind, is] of Object.entries(kinds)) {
    if (tracks.filter((track) => track.some(is)).length > 1) problems.push(`together: two ${kind} attacks`);
  }
  for (const step of tracks.flat()) {
    if (step.do === 'setpiece' || step.do === 'open' || step.do === 'together') problems.push(`together: has ${step.do}`);
  }
  return problems;
}
