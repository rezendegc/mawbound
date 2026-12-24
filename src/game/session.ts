/** Progress since the page was loaded. Moves into the save in step 05. */
export const session = {
  /** True until one run has ended. */
  firstRun: true,
  /** Maps whose boss has been reached: their boss gate is open. */
  reached: new Set<number>(),
};
