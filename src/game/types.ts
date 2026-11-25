// Core data types for the Rang card game.

export type Suit = 'S' | 'H' | 'D' | 'C';

/** Rank 2..14 where 11 = Jack, 12 = Queen, 13 = King, 14 = Ace (aces high). */
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  id: string; // e.g. "S14" for the Ace of Spades
  suit: Suit;
  rank: Rank;
}

/** Seats go clockwise: 0 = you (bottom), 1 = left, 2 = partner (top), 3 = right. */
export type Seat = 0 | 1 | 2 | 3;

/** Team 0 = seats 0 & 2 (you + partner), team 1 = seats 1 & 3. */
export type Team = 0 | 1;

export type Bid = number | 'pass';

export interface PlayedCard {
  seat: Seat;
  card: Card;
}

export type Phase =
  | 'bidding' // everyone sees 5 cards and bids once, in turn
  | 'chooseRang' // the bidder picks the hidden trump suit
  | 'playing' // tricks are being played
  | 'trickComplete' // all 4 cards are on the table, waiting to be collected
  | 'handOver'; // all 13 tricks played, result decided

export interface HandResult {
  bidder: Seat;
  bid: number;
  rang: Suit;
  bidTeam: Team;
  tricks: [number, number];
  winnerTeam: Team;
  revealed: boolean;
}

export interface LogEntry {
  id: number;
  text: string;
}

export interface GameState {
  phase: Phase;
  players: string[]; // display names by seat
  dealer: Seat;
  deck: Card[]; // undealt cards (the remaining 8 per player during bidding)
  hands: Card[][]; // indexed by seat

  // Bidding
  bids: (Bid | null)[]; // null = has not acted yet
  bidTurn: Seat;
  bidsTaken: number; // how many players have acted
  highBid: number | null;
  highBidder: Seat | null;

  // Contract
  bidder: Seat | null;
  bid: number;
  rang: Suit | null;
  rangCard: Card | null; // the face-down card that marks the rang
  revealed: boolean;
  revealedBy: Seat | null;

  // Trick play
  turn: Seat;
  trick: PlayedCard[];
  trickNumber: number; // 1..13
  lastTrickWinner: Seat | null;
  streakSeat: Seat | null; // player who won the previous trick (for "two in a row")
  pile: number; // tricks waiting in the middle after the reveal
  teamTricks: [number, number];
  played: Card[]; // every card already played this hand
  voids: Suit[][]; // suits each seat has shown they are out of (public info)
  lastCollect: { team: Team; count: number } | null; // most recent pile collection

  // Match
  handNumber: number;
  handsWon: [number, number];
  target: number; // hands needed to win the match
  history: HandResult[];
  matchOver: boolean;

  log: LogEntry[];
}
