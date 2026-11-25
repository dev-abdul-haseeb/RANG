// Deck helpers: building, shuffling, sorting and naming cards.
import { Card, Rank, Seat, Suit, Team } from './types';

export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
export const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export const SUIT_SYMBOL: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const SUIT_NAME: Record<Suit, string> = {
  S: 'Spades',
  H: 'Hearts',
  D: 'Diamonds',
  C: 'Clubs',
};

export function isRed(suit: Suit) {
  return suit === 'H' || suit === 'D';
}

export function rankLabel(rank: Rank): string {
  switch (rank) {
    case 14:
      return 'A';
    case 13:
      return 'K';
    case 12:
      return 'Q';
    case 11:
      return 'J';
    default:
      return String(rank);
  }
}

export function cardLabel(card: Card) {
  return `${rankLabel(card.rank)}${SUIT_SYMBOL[card.suit]}`;
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) deck.push({ id: `${suit}${rank}`, suit, rank });
  }
  return deck;
}

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Sort a hand by suit (alternating colours) then by rank, high to low. */
const SUIT_ORDER: Record<Suit, number> = { S: 0, H: 1, C: 2, D: 3 };
export function sortHand(hand: Card[]): Card[] {
  return [...hand].sort((a, b) =>
    a.suit === b.suit ? b.rank - a.rank : SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit]
  );
}

export const nextSeat = (seat: Seat): Seat => ((seat + 1) % 4) as Seat;
export const teamOf = (seat: Seat): Team => (seat % 2) as Team;
export const partnerOf = (seat: Seat): Seat => ((seat + 2) % 4) as Seat;
