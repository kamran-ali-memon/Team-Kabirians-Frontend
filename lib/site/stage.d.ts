export type TeamState = { ids: number[]; at: number; pick: (index: number) => void };

export type Stage = {
  /** Draw one frame again; only needed when motion is reduced. */
  redraw(): void;
  /** Start the opening scene (once per visit). */
  cue(): void;
  /** Each of these puts a set on the page and returns the function that takes it off again. */
  hero(stage: HTMLElement, arena: HTMLElement): () => void;
  team(host: HTMLElement, state: TeamState): () => void;
  podium(host: HTMLElement): () => void;
};

export function createStage(fontFamily: string): Stage;
