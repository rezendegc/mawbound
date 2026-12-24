// Vite loads the sources, which import without file extensions.
import { runnerImport } from 'vite';
import type * as Sim from '../src/core/sim.ts';

const { module } = await runnerImport<typeof Sim>('./src/core/sim.ts');
console.log(module.summary().join('\n'));
