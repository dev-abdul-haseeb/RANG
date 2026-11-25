// Pure game engine for Rang. Every rule lives here; the UI and the AI only
// dispatch actions and read state. `rangReducer` never mutates its input.
import { cardLabel, createDeck, nextSeat, shuffle, sortHand, SUIT_NAME, teamOf } from './deck';
import { Bid, Card, GameState, HandResult, PlayedCard, Seat, Suit, Team } from './types';

export const MIN_BID = 8;
export const MAX_BID = 13;
export const TRICKS_PER_HAND = 13;
export const FIRST_DEAL = 5; // cards seen before bidding

export type Action =
  | { type: 'NEW_MATCH'; players: string[]; target: number }
  | { type: 'BID'; seat: Seat; bid: Bid }
  | { type: 'CHOOSE_RANG'; suit: Suit }
  | { type: 'REVEAL'; seat: Seat }
  | { type: 'PLAY'; seat: Seat; cardId: string; reveal?: boolean }
  | { type: 'COLLECT_TRICK' }
  | { type: 'NEXT_HAND' };

let logId = 0;
const withLog = (state: GameState, text: string): GameState['log'] =>
  [...state.log, { id: ++logId, text }].slice(-30);

// ---------------------------------------------------------------- dealing

function dealHand(base: GameState, dealer: Seat): GameState {
  const deck = shuffle(createDeck());
  const hands: Card[][] = [[], [], [], []];
  // Deal 5 cards to each player, starting left of the dealer.
  let seat = nextSeat(dealer);
  for (let i = 0; i < FIRST_DEAL * 4; i++) {
    hands[seat].push(deck.shift()!);
    seat = nextSeat(seat);
  }
  const firstBidder = nextSeat(dealer);
  const state: GameState = {
    ...base,
    phase: 'bidding',
    dealer,
    deck,
    hands: hands.map(sortHand),
    bids: [null, null, null, null],
    bidTurn: firstBidder,
    bidsTaken: 0,
    highBid: null,
    highBidder: null,
    bidder: null,
    bid: 0,
    rang: null,
    rangCard: null,
    revealed: false,
    revealedBy: null,
    turn: firstBidder,
    trick: [],
    trickNumber: 1,
    lastTrickWinner: null,
    streakSeat: null,
    pile: 0,
    teamTricks: [0, 0],
    played: [],
    voids: [[], [], [], []],
    lastCollect: null,
    handNumber: base.handNumber + 1,
  };
  return {
    ...state,
    log: withLog(state, `Hand ${state.handNumber}: ${base.players[dealer]} deals 5 cards each.`),
  };
}

export function createMatch(players: string[], target: number): GameState {
  const empty: GameState = {
    phase: 'bidding',
    players,
    dealer: 3,
    deck: [],
    hands: [[], [], [], []],
    bids: [null, null, null, null],
    bidTurn: 0,
    bidsTaken: 0,
    highBid: null,
    highBidder: null,
    bidder: null,
    bid: 0,
    rang: null,
    rangCard: null,
    revealed: false,
    revealedBy: null,
    turn: 0,
    trick: [],
    trickNumber: 1,
    lastTrickWinner: null,
    streakSeat: null,
    pile: 0,
    teamTricks: [0, 0],
    played: [],
    voids: [[], [], [], []],
    lastCollect: null,
    handNumber: 0,
    handsWon: [0, 0],
    target,
    history: [],
    matchOver: false,
    log: [],
  };
  // Dealer is seat 3 so that you (seat 0) are first to bid in hand 1.
  return dealHand(empty, 3);
}

// ---------------------------------------------------------------- rule helpers

/** Index (in the trick) of the winning card. `trump` is null while the rang is hidden. */
export function winningIndex(trick: PlayedCard[], trump: Suit | null): number {
  if (trick.length === 0) return -1;
  const led = trick[0].card.suit;
  let best = 0;
  for (let i = 1; i < trick.length; i++) {
    const c = trick[i].card;
    const b = trick[best].card;
    const cTrump = trump !== null && c.suit === trump;
    const bTrump = trump !== null && b.suit === trump;
    if (cTrump && !bTrump) best = i;
    else if (cTrump === bTrump && c.suit === b.suit && c.rank > b.rank) best = i;
    else if (!cTrump && !bTrump && c.suit === led && b.suit !== led) best = i;
  }
  return best;
}

/** Trump that currently counts for winning tricks (only after the reveal). */
export const activeTrump = (s: GameState): Suit | null => (s.revealed ? s.rang : null);

export function currentWinner(s: GameState): Seat | null {
  const i = winningIndex(s.trick, activeTrump(s));
  return i < 0 ? null : s.trick[i].seat;
}

export function ledSuit(s: GameState): Suit | null {
  return s.trick.length ? s.trick[0].card.suit : null;
}

/** Cards a seat may legally play: must follow the led suit if able. */
export function legalCards(s: GameState, seat: Seat): Card[] {
  const hand = s.hands[seat];
  const led = ledSuit(s);
  if (!led) return hand;
  const follow = hand.filter((c) => c.suit === led);
  return follow.length ? follow : hand;
}

/**
 * The bidder may reveal the rang at any time during play. Any other player
 * may reveal it on their turn when they cannot follow the led suit.
 */
export function canReveal(s: GameState, seat: Seat): boolean {
  if (s.phase !== 'playing' || s.revealed || s.rang === null) return false;
  if (seat === s.bidder) return true;
  const led = ledSuit(s);
  return s.turn === seat && led !== null && !s.hands[seat].some((c) => c.suit === led);
}

/** Tricks still to be decided: unplayed tricks plus the waiting pile. */
export function tricksUndecided(s: GameState): number {
  const finished = s.phase === 'trickComplete' || s.phase === 'handOver' ? s.trickNumber : s.trickNumber - 1;
  return TRICKS_PER_HAND - finished + s.pile;
}

/** Returns the team whose result is already guaranteed, if any. */
export function decidedTeam(s: GameState): Team | null {
  if (s.bidder === null) return null;
  const bidTeam = teamOf(s.bidder);
  const defTeam = (1 - bidTeam) as Team;
  if (s.teamTricks[bidTeam] >= s.bid) return bidTeam;
  if (s.teamTricks[defTeam] > TRICKS_PER_HAND - s.bid) return defTeam;
  return null;
}

// ---------------------------------------------------------------- reducer

function reveal(s: GameState, seat: Seat): GameState {
  const text = `${s.players[seat]} reveals the rang: ${SUIT_NAME[s.rang!]}! (${cardLabel(s.rangCard!)})`;
  return { ...s, revealed: true, revealedBy: seat, log: withLog(s, text) };
}

function finishBidding(s: GameState): GameState {
  let bidder = s.highBidder;
  let bid = s.highBid ?? MIN_BID;
  let text: string;
  if (bidder === null) {
    bidder = nextSeat(s.dealer); // all passed: first player becomes bidder at 8
    bid = MIN_BID;
    text = `Everyone passed. ${s.players[bidder]} must play a bid of ${MIN_BID}.`;
  } else {
    text = `${s.players[bidder]} wins the bid with ${bid}.`;
  }
  return { ...s, phase: 'chooseRang', bidder, bid, turn: bidder, log: withLog(s, text) };
}

export function rangReducer(s: GameState, action: Action): GameState {
  switch (action.type) {
    case 'NEW_MATCH':
      return createMatch(action.players, action.target);

    case 'BID': {
      if (s.phase !== 'bidding' || action.seat !== s.bidTurn) return s;
      const { seat, bid } = action;
      if (bid !== 'pass') {
        const min = s.highBid === null ? MIN_BID : s.highBid + 1;
        if (bid < min || bid > MAX_BID) return s;
      }
      const bids = [...s.bids];
      bids[seat] = bid;
      let next: GameState = {
        ...s,
        bids,
        bidsTaken: s.bidsTaken + 1,
        highBid: bid === 'pass' ? s.highBid : bid,
        highBidder: bid === 'pass' ? s.highBidder : seat,
        log: withLog(s, bid === 'pass' ? `${s.players[seat]} passes.` : `${s.players[seat]} bids ${bid}.`),
      };
      if (next.bidsTaken >= 4) return finishBidding(next);
      next = { ...next, bidTurn: nextSeat(seat), turn: nextSeat(seat) };
      return next;
    }

    case 'CHOOSE_RANG': {
      if (s.phase !== 'chooseRang' || s.bidder === null) return s;
      const bidder = s.bidder;
      const ofSuit = s.hands[bidder].filter((c) => c.suit === action.suit);
      if (!ofSuit.length) return s; // must hold a card of the rang to place face down
      const rangCard = ofSuit.reduce((a, b) => (b.rank > a.rank ? b : a));
      // Deal the remaining cards until everyone holds 13.
      const deck = [...s.deck];
      const hands = s.hands.map((h) => [...h]);
      let seat = nextSeat(s.dealer);
      while (deck.length) {
        hands[seat].push(deck.shift()!);
        seat = nextSeat(seat);
      }
      return {
        ...s,
        phase: 'playing',
        rang: action.suit,
        rangCard,
        deck: [],
        hands: hands.map(sortHand),
        turn: bidder,
        log: withLog(s, `${s.players[bidder]} places the rang face down. ${s.players[bidder]} leads.`),
      };
    }

    case 'REVEAL':
      return canReveal(s, action.seat) ? reveal(s, action.seat) : s;

    case 'PLAY': {
      if (s.phase !== 'playing' || action.seat !== s.turn) return s;
      let state = s;
      if (action.reveal && canReveal(state, action.seat)) state = reveal(state, action.seat);
      const seat = action.seat;
      const card = state.hands[seat].find((c) => c.id === action.cardId);
      if (!card || !legalCards(state, seat).some((c) => c.id === card.id)) return s;

      const led = ledSuit(state);
      const voids = state.voids.map((v) => [...v]);
      if (led && card.suit !== led && !voids[seat].includes(led)) voids[seat].push(led);

      const hands = state.hands.map((h, i) => (i === seat ? h.filter((c) => c.id !== card.id) : h));
      const trick = [...state.trick, { seat, card }];
      return {
        ...state,
        hands,
        trick,
        voids,
        played: [...state.played, card],
        phase: trick.length === 4 ? 'trickComplete' : 'playing',
        turn: trick.length === 4 ? state.turn : nextSeat(seat),
        lastCollect: null,
      };
    }

    case 'COLLECT_TRICK': {
      if (s.phase !== 'trickComplete') return s;
      const winner = s.trick[winningIndex(s.trick, activeTrump(s))].seat;
      const team = teamOf(winner);
      const teamTricks: [number, number] = [...s.teamTricks];
      let pile = s.pile;
      let streakSeat: Seat | null = winner;
      let lastCollect: GameState['lastCollect'] = null;
      let text: string;

      if (!s.revealed) {
        // Before the reveal each trick goes straight to the winning team.
        teamTricks[team] += 1;
        text = `${s.players[winner]} wins trick ${s.trickNumber}.`;
      } else {
        // After the reveal tricks wait in the middle until the same player wins two in a row.
        pile += 1;
        if (s.streakSeat === winner) {
          teamTricks[team] += pile;
          lastCollect = { team, count: pile };
          text = `${s.players[winner]} wins two in a row and collects ${pile} trick${pile > 1 ? 's' : ''}!`;
          pile = 0;
          streakSeat = null; // a fresh pair is needed for the next collection
        } else {
          text = `${s.players[winner]} wins trick ${s.trickNumber}. It waits in the middle (${pile}).`;
        }
      }

      const isLast = s.trickNumber >= TRICKS_PER_HAND;
      if (isLast && pile > 0) {
        // Any tricks still waiting go to the team that won the final trick.
        teamTricks[team] += pile;
        lastCollect = { team, count: pile };
        text += ` Last trick: ${s.players[winner]}'s team takes the ${pile} waiting.`;
        pile = 0;
      }

      let next: GameState = {
        ...s,
        teamTricks,
        pile,
        streakSeat,
        lastCollect,
        lastTrickWinner: winner,
        trick: [],
        log: withLog(s, text),
      };

      if (!isLast) {
        return { ...next, phase: 'playing', turn: winner, trickNumber: s.trickNumber + 1 };
      }

      // ---- hand over
      const bidTeam = teamOf(s.bidder!);
      const made = teamTricks[bidTeam] >= s.bid;
      const winnerTeam = (made ? bidTeam : 1 - bidTeam) as Team;
      const result: HandResult = {
        bidder: s.bidder!,
        bid: s.bid,
        rang: s.rang!,
        bidTeam,
        tricks: teamTricks,
        winnerTeam,
        revealed: s.revealed,
      };
      const handsWon: [number, number] = [...s.handsWon];
      handsWon[winnerTeam] += 1;
      next = {
        ...next,
        phase: 'handOver',
        revealed: true, // show the rang to everyone at the end
        handsWon,
        history: [...s.history, result],
        matchOver: handsWon[winnerTeam] >= s.target,
      };
      return {
        ...next,
        log: withLog(
          next,
          made
            ? `Bid made! ${teamTricks[bidTeam]} of ${s.bid} tricks.`
            : `Bid failed: ${teamTricks[bidTeam]} of ${s.bid} tricks. Defenders win.`
        ),
      };
    }

    case 'NEXT_HAND':
      if (s.phase !== 'handOver' || s.matchOver) return s;
      return dealHand(s, nextSeat(s.dealer));

    default:
      return s;
  }
}
