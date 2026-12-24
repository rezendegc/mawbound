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

/** Checks a list of steps against the fairness rules that need no simulation. Returns what is wrong. */
export function patternProblems(steps: readonly Step[], limits: PatternLimits): string[] {
  const problems: string[] = [];
  let warned = 0;
  for (const step of steps) {
    if (step.do === 'telegraph') {
      warned = step.time;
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
  const last = steps.at(-1);
  if (last?.do !== 'open' || last.time < limits.opening.min || last.time > limits.opening.max) {
    problems.push('does not end in an opening');
  }
  return problems;
}
