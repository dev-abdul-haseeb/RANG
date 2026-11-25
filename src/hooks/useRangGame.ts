// Connects the pure engine to React: holds the game state, runs the computer
// players on timers, collects finished tricks, plays haptics, and saves the
// match to history when it ends.
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { chooseBid, choosePlay, chooseRang } from '../game/ai';
import { createMatch, rangReducer } from '../game/engine';
import { Bid, Seat, Suit } from '../game/types';
import { buildRecord, saveMatch } from '../services/history';

export const HUMAN: Seat = 0;

const AI_BID_DELAY = 850;
const AI_PLAY_DELAY = 700;
const TRICK_SHOW_TIME = 1150;

function haptic(kind: 'tap' | 'success' | 'error' | 'heavy') {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'tap') Haptics.selectionAsync();
    else if (kind === 'heavy') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    else Haptics.notificationAsync(kind === 'success' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error);
  } catch {
    // Haptics are optional.
  }
}

export function useRangGame(players: string[], target: number) {
  const [state, dispatch] = useReducer(rangReducer, undefined, () => createMatch(players, target));
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const savedFor = useRef<number | null>(null);
  const matchId = useRef(0);

  // ---- computer players and trick collection
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (state.phase === 'bidding' && state.bidTurn !== HUMAN) {
      timer = setTimeout(() => dispatch({ type: 'BID', seat: state.bidTurn, bid: chooseBid(state, state.bidTurn) }), AI_BID_DELAY);
    } else if (state.phase === 'chooseRang' && state.bidder !== HUMAN && state.bidder !== null) {
      timer = setTimeout(() => dispatch({ type: 'CHOOSE_RANG', suit: chooseRang(state, state.bidder!) }), AI_BID_DELAY);
    } else if (state.phase === 'playing' && state.turn !== HUMAN) {
      timer = setTimeout(() => {
        const move = choosePlay(state, state.turn);
        dispatch({ type: 'PLAY', seat: state.turn, ...move });
      }, AI_PLAY_DELAY);
    } else if (state.phase === 'trickComplete') {
      timer = setTimeout(() => dispatch({ type: 'COLLECT_TRICK' }), TRICK_SHOW_TIME);
    }
    return () => clearTimeout(timer);
  }, [state]);

  // ---- feedback when it becomes your turn / a hand ends
  useEffect(() => {
    if (state.phase === 'playing' && state.turn === HUMAN) haptic('tap');
  }, [state.phase, state.turn]);

  useEffect(() => {
    if (state.revealed && state.phase === 'playing') haptic('heavy');
  }, [state.revealed, state.phase]);

  useEffect(() => {
    if (state.phase !== 'handOver') return;
    const last = state.history[state.history.length - 1];
    haptic(last?.winnerTeam === 0 ? 'success' : 'error');
  }, [state.phase, state.history]);

  // ---- save the finished match once
  useEffect(() => {
    if (!state.matchOver || savedFor.current === matchId.current) return;
    savedFor.current = matchId.current;
    setSaveStatus('Saving to history…');
    saveMatch(buildRecord(state.players, state.target, state.handsWon, state.history))
      .then((where) => setSaveStatus(where === 'cloud' ? '✓ Saved to cloud history' : '✓ Saved on this device (syncs to cloud when online)'))
      .catch(() => setSaveStatus('Could not save this match'));
  }, [state.matchOver, state.players, state.target, state.handsWon, state.history]);

  // ---- actions for the human player
  const bid = useCallback((b: Bid) => dispatch({ type: 'BID', seat: HUMAN, bid: b }), []);
  const pickRang = useCallback((suit: Suit) => {
    haptic('heavy');
    dispatch({ type: 'CHOOSE_RANG', suit });
  }, []);
  const reveal = useCallback(() => dispatch({ type: 'REVEAL', seat: HUMAN }), []);
  const play = useCallback((cardId: string) => {
    haptic('tap');
    dispatch({ type: 'PLAY', seat: HUMAN, cardId });
  }, []);
  const nextHand = useCallback(() => dispatch({ type: 'NEXT_HAND' }), []);
  const restart = useCallback(() => {
    matchId.current += 1;
    setSaveStatus(null);
    dispatch({ type: 'NEW_MATCH', players, target });
  }, [players, target]);

  return { state, saveStatus, bid, pickRang, reveal, play, nextHand, restart };
}
