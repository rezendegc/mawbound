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
} as const satisfies Record<string, readonly Line[]>;

export type SceneId = keyof typeof SCENES;

/** Said once on arriving in town after a map's boss falls. */
export const AFTER_BOSS: readonly { map: number; scene: SceneId }[] = [
  { map: 1, scene: 'firstBoss' },
  { map: 2, scene: 'secondBoss' },
  { map: 3, scene: 'thirdBoss' },
  { map: 4, scene: 'fourthBoss' },
  { map: 5, scene: 'fifthBoss' },
  { map: 6, scene: 'sixthBoss' },
];
