/** Everything said in the game's scenes. At most 3 boxes of 90 characters each, always skippable. */
export interface Line {
  who: string;
  text: string;
}

const vael = (text: string): Line => ({ who: 'VAEL', text });
const king = (text: string): Line => ({ who: 'KING ALDREN', text });

export const SCENES = {
  vaelIntro: [
    vael('The king sent somebody shiny. How thoughtful.'),
    vael('Hold still, champion. I only want everything you have.'),
  ],
  vaelLoss: [
    vael('So that was the best Dawnmere had. I cleared my whole evening for this.'),
    vael('I will take those. You were not doing much with them.'),
  ],
  vaelWin: [
    vael('Ha! You actually did it. Nobody actually does it.'),
    vael('Sadly the curse does not care who wins. You should have read the small print.'),
  ],
  kingLoss: [
    king('You fell into the Maw. The bell tower pulled you out, and it can do that again.'),
    king('But every toll cracks the bell. This is the last chance we get. No pressure.'),
    king('Vael gave your gifts to the things living down there. Go and ask for them back.'),
  ],
  kingWin: [
    king('You beat him, and it still took everything. I saw it. Keep the cape. You earned it.'),
    king('The bell can pull you out each time you fall in there, but every toll cracks it.'),
    king('Your gifts are down there, in worse hands. So is he, I think. He never stays dead.'),
  ],
  firstBoss: [
    king('A gift came home with you. Good. Try not to lose it this time.'),
    king('The Maw took Market Street while you were down there. The merchant lives in a tent now.'),
    king('We hurt it, and it grew. Nobody can say why. I will ask the scholars.'),
  ],
  secondBoss: [
    king('You got the lantern out of that mine. The miners say it sang the whole way up.'),
    king('The Old Woods are fraying. Do not send anyone there who cannot run.'),
    king('It grew again. My scholars have a theory. I have told them to keep it.'),
  ],
  thirdBoss: [
    king('The foundry is cold for the first time in years. Your hands remember how to parry.'),
    king('The forge went into the Maw last night. The smith is in a tent, cursing us both.'),
    king('I have been told something about those guardians. Not yet. Let me be sure.'),
  ],
  /** The twist: see beat 3 in docs/design/story.md. */
  fourthBoss: [
    king('They were not guarding the Maw. They were plugging it. Each one you kill widens it.'),
    king('I knew. Nobody beats Vael without your strength, so I let the town pay for it.'),
    king('The Quarry is fraying now. Two plugs are left, and then him. Hate me on the way.'),
  ],
  /** After the truth: townsfolk are angry, or come anyway. */
  fifthBoss: [
    { who: 'BAKER', text: 'My house went into that hole. You stopped a clock for it. Was it worth it?' },
    { who: 'SMITH', text: 'I sleep in a tent and I am still coming. Somebody has to carry your spare hammer.' },
    king('The Garden is fraying. One plug left. I will not ask you to stop, and I will not stop you.'),
  ],
  /** The last plug was the player's own shape. Only the keep is left. */
  sixthBoss: [
    { who: 'SMITH', text: 'The houses are gone. I am in the cellar of the keep, with eleven people and an anvil.' },
    king('That was the last plug, and it had your face. I am sorry. I would have knocked first.'),
    king('You have everything back now, and he knows it. The last gate is open.'),
  ],
  /** Before the last fight, once. */
  finaleIntro: [
    vael('You again. In my plaza. I kept the crater just the way you left it.'),
    vael('You took it all back, and broke six plugs to do it. I could not have done it without you.'),
    vael('Now hold still. It worked so well last time.'),
  ],
  finaleWin: [
    vael('Huh. No curse left, and no plugs either. I should have kept one for myself.'),
    vael('I was only ever hungry, you know. Mind the edge. It closes fast.'),
  ],
  /** As the Maw closes; the credits follow. */
  ending: [
    king('It is closing. I can hear the market. I never thought I would miss the market.'),
    king('It is giving everything back, one street at a time. Come up here and look.'),
  ],
  seventhBoss: [
    king('You paid for all of this, and I sent the bill. I will be sorry for a long while.'),
    { who: 'SMITH', text: 'My forge came back with a fish in it. I am keeping the fish.' },
    king('The scar still opens for you, if you ever miss them. The scholars call it exercise.'),
  ],
} as const satisfies Record<string, readonly Line[]>;

export type SceneId = keyof typeof SCENES;

/** What is said instead to a player who won the prologue. The king's first words are `kingWin`. */
export const DAWN_SCENES: Partial<Record<SceneId, readonly Line[]>> = {
  firstBoss: [
    king('A gift came home. You beat him with all six once, so I will not call one a miracle.'),
    ...SCENES.firstBoss.slice(1),
  ],
  secondBoss: [
    king('The miners saw your cape come up the shaft and cheered. They think it is over.'),
    ...SCENES.secondBoss.slice(1),
  ],
  thirdBoss: [
    king('The forge went into the Maw. The smith asks if you could win faster, like last time.'),
    SCENES.thirdBoss[1],
  ],
  fourthBoss: [
    SCENES.fourthBoss[0],
    king('I knew. You had killed him once, and it was not enough. So I let the town pay for more.'),
    SCENES.fourthBoss[2],
  ],
  fifthBoss: [
    { who: 'BAKER', text: 'You beat him once. I watched it from my window. I do not have a window now.' },
    ...SCENES.fifthBoss.slice(1),
  ],
  sixthBoss: [
    SCENES.sixthBoss[0],
    king('That was the last plug. It had your face, and your cape. It wore it worse.'),
    SCENES.sixthBoss[2],
  ],
  finaleIntro: [
    vael('You again. Nobody has killed me twice, and I would like to keep it that way.'),
    vael('You kept the cape. I said to read the small print, not to wear it.'),
    vael('There is no curse this time. I spent it all on you. Hold still.'),
  ],
  finaleWin: [
    vael('Twice. Nobody does it twice. Please note that I was tired.'),
    SCENES.finaleWin[1],
  ],
  ending: [
    king('It is closing. Your first dawn was a trick of his. This one is real.'),
    SCENES.ending[1],
  ],
  seventhBoss: [
    king('The market calls you First Dawn now. I did not tell them. I think the cape did.'),
    ...SCENES.seventhBoss.slice(1),
  ],
};

/** Said once on arriving in town after a map's boss falls. */
export const AFTER_BOSS: readonly { map: number; scene: SceneId }[] = [
  { map: 1, scene: 'firstBoss' },
  { map: 2, scene: 'secondBoss' },
  { map: 3, scene: 'thirdBoss' },
  { map: 4, scene: 'fourthBoss' },
  { map: 5, scene: 'fifthBoss' },
  { map: 6, scene: 'sixthBoss' },
  { map: 7, scene: 'seventhBoss' },
];
