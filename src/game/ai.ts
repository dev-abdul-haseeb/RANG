// Computer opponents. The AI only uses information its seat could know:
// its own cards, cards already played, public voids, and the rang only if it
// is the bidder or the rang has been revealed.
import { partnerOf, teamOf } from './deck';
import {
  activeTrump,
  canReveal,
  currentWinner,
  ledSuit,
  legalCards,
  MAX_BID,
  MIN_BID,
  rangReducer,
  winningIndex,
} from './engine';
import { Bid, Card, GameState, Seat, Suit } from './types';

const byRankAsc = (a: Card, b: Card) => a.rank - b.rank;
const lowest = (cards: Card[]) => [...cards].sort(byRankAsc)[0];
const highest = (cards: Card[]) => [...cards].sort(byRankAsc)[cards.length - 1];

function suitCounts(cards: Card[]) {
  const counts: Record<Suit, { n: number; sum: number }> = {
    S: { n: 0, sum: 0 },
    H: { n: 0, sum: 0 },
    D: { n: 0, sum: 0 },
    C: { n: 0, sum: 0 },
  };
  for (const c of cards) {
    counts[c.suit].n += 1;
    counts[c.suit].sum += c.rank;
  }
  return counts;
}

/** Longest suit, ties broken by higher cards. */
function bestSuit(cards: Card[]): Suit {
  const counts = suitCounts(cards);
  return (Object.keys(counts) as Suit[]).sort(
    (a, b) => counts[b].n - counts[a].n || counts[b].sum - counts[a].sum
  )[0];
}

/** True when no unseen card of the same suit outranks this card. */
function isMaster(s: GameState, seat: Seat, card: Card): boolean {
  const seen = new Set([...s.played, ...s.hands[seat], ...s.trick.map((t) => t.card)].map((c) => c.id));
  for (let r = card.rank + 1; r <= 14; r++) {
    if (!seen.has(`${card.suit}${r}`)) return false;
  }
  return true;
}

// ---------------------------------------------------------------- bidding

export function chooseBid(s: GameState, seat: Seat): Bid {
  // Never outbid your own partner.
  if (s.highBidder !== null && s.highBidder === partnerOf(seat)) return 'pass';
  const hand = s.hands[seat];
  const trump = bestSuit(hand);
  const len = hand.filter((c) => c.suit === trump).length;
  let strength = 0;
  for (const c of hand) {
    if (c.rank === 14) strength += 1;
    else if (c.rank === 13) strength += 0.6;
    else if (c.rank === 12) strength += 0.25;
  }
  if (len >= 3) strength += 1;
  if (len >= 4) strength += 0.8;
  if (len >= 5) strength += 0.7;
  if (hand.some((c) => c.suit === trump && c.rank >= 13)) strength += 0.3;

  let worth = 0;
  if (strength >= 4.4) worth = 11;
  else if (strength >= 3.4) worth = 10;
  else if (strength >= 2.5) worth = 9;
  else if (strength >= 1.6) worth = MIN_BID;

  const needed = s.highBid === null ? MIN_BID : s.highBid + 1;
  if (worth >= needed && needed <= MAX_BID) return needed;
  return 'pass';
}

export function chooseRang(s: GameState, seat: Seat): Suit {
  return bestSuit(s.hands[seat]);
}

// ---------------------------------------------------------------- card play

function shouldReveal(s: GameState, seat: Seat): boolean {
  if (!canReveal(s, seat) || s.trick.length === 0) return false;
  const led = ledSuit(s)!;
  if (s.hands[seat].some((c) => c.suit === led)) return false; // only reveal when void
  const bidTeam = teamOf(s.bidder!);
  if (teamOf(seat) !== bidTeam) return true; // defenders always force the reveal
  if (seat === s.bidder) {
    const winner = currentWinner(s);
    const partnerWinning = winner !== null && teamOf(winner) === teamOf(seat);
    const holdsTrump = s.hands[seat].some((c) => c.suit === s.rang);
    return holdsTrump && !partnerWinning;
  }
  return false; // the bidder's partner keeps the secret for the bidder
}

function discard(cards: Card[], trump: Suit | null): Card {
  const nonTrump = cards.filter((c) => c.suit !== trump);
  return lowest(nonTrump.length ? nonTrump : cards);
}

function chooseLead(s: GameState, seat: Seat, legal: Card[]): Card {
  const known = s.revealed || seat === s.bidder ? s.rang : null;
  const nonTrump = legal.filter((c) => c.suit !== known);
  const masters = nonTrump.filter((c) => isMaster(s, seat, c));
  const isDefender = s.bidder !== null && teamOf(seat) !== teamOf(s.bidder);

  if (!s.revealed && isDefender) {
    // Lead a suit the bidder is known to be out of, to force the reveal.
    const target = legal.filter((c) => s.voids[s.bidder!].includes(c.suit));
    if (target.length) return lowest(target);
  }
  if (masters.length) return highest(masters);
  if (s.revealed && known) {
    const trumps = legal.filter((c) => c.suit === known);
    const masterTrump = trumps.filter((c) => isMaster(s, seat, c));
    if (masterTrump.length) return highest(masterTrump);
  }
  if (nonTrump.length) {
    // Low card from the shortest side suit.
    const counts = suitCounts(nonTrump);
    const shortest = (Object.keys(counts) as Suit[])
      .filter((k) => counts[k].n > 0)
      .sort((a, b) => counts[a].n - counts[b].n)[0];
    return lowest(nonTrump.filter((c) => c.suit === shortest));
  }
  return lowest(legal);
}

function chooseFollow(s: GameState, seat: Seat, legal: Card[]): Card {
  const led = ledSuit(s)!;
  const trump = activeTrump(s);
  const known = s.revealed || seat === s.bidder ? s.rang : null;
  const winIdx = winningIndex(s.trick, trump);
  const winning = s.trick[winIdx];
  const partnerWinning = teamOf(winning.seat) === teamOf(seat);
  const lastToPlay = s.trick.length === 3;
  const partnerSafe = partnerWinning && (lastToPlay || isMaster(s, seat, winning.card));

  if (legal[0].suit === led) {
    // Following suit.
    if (partnerSafe || partnerWinning) return lowest(legal);
    if (trump && winning.card.suit === trump && led !== trump) return lowest(legal);
    const beaters = legal.filter((c) => c.rank > winning.card.rank);
    if (!beaters.length) return lowest(legal);
    if (lastToPlay) return lowest(beaters);
    const masterBeaters = beaters.filter((c) => isMaster(s, seat, c));
    return masterBeaters.length ? lowest(masterBeaters) : highest(beaters);
  }

  // Cannot follow suit.
  if (!trump) return discard(legal, known); // rang still hidden: trumps cannot win yet
  if (partnerSafe) return discard(legal, trump);
  const trumps = legal.filter((c) => c.suit === trump);
  if (!trumps.length) return discard(legal, trump);
  if (winning.card.suit === trump) {
    const over = trumps.filter((c) => c.rank > winning.card.rank);
    return over.length ? lowest(over) : discard(legal, trump);
  }
  return lowest(trumps);
}

export interface AiPlay {
  cardId: string;
  reveal: boolean;
}

export function choosePlay(s: GameState, seat: Seat): AiPlay {
  if (shouldReveal(s, seat)) {
    // Reveal first, then choose a card knowing the rang is active.
    const after = rangReducer(s, { type: 'REVEAL', seat });
    return { cardId: chooseCard(after, seat).id, reveal: true };
  }
  return { cardId: chooseCard(s, seat).id, reveal: false };
}

function chooseCard(s: GameState, seat: Seat): Card {
  const legal = legalCards(s, seat);
  if (legal.length === 1) return legal[0];
  return s.trick.length === 0 ? chooseLead(s, seat, legal) : chooseFollow(s, seat, legal);
}
