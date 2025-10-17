export interface GameState {
  j1: string;
  j2: string;
  c2Move: number;
  stake: string;
  lastAction: number;
  isGameOver: boolean;
}

export const MOVES: { [key: string]: number } = {
  Null: 0,
  Rock: 1,
  Paper: 2,
  Scissors: 3,
  Spock: 4,
  Lizard: 5,
};
