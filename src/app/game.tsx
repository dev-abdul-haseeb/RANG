// The game table. Reads the match settings from the route, runs the game via
// useRangGame, and lays out the scoreboard, seats, trick area and your hand.
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BidPanel, RangPicker, RevealButton, StatusLine } from '../components/ActionPanel';
import { CollectBanner, RevealBanner } from '../components/Banner';
import GameButton from '../components/GameButton';
import Hand from '../components/Hand';
import ResultModal from '../components/ResultModal';
import Seat from '../components/Seat';
import TrickArea from '../components/TrickArea';
import { SUIT_SYMBOL, teamOf } from '../game/deck';
import { canReveal, currentWinner, decidedTeam, legalCards, MIN_BID } from '../game/engine';
import { Card, Seat as SeatId } from '../game/types';
import { HUMAN, useRangGame } from '../hooks/useRangGame';
import { colors, MAX_CONTENT_WIDTH, radius, teamColor } from '../theme';

const goHome = () => (router.canGoBack() ? router.back() : router.replace('/'));

const BOT_NAMES = ['Sana', 'Hamza', 'Ayesha']; // left, partner (top), right

export default function GameScreen() {
  const params = useLocalSearchParams<{ name?: string; target?: string }>();
  const players = useMemo(() => [params.name || 'You', BOT_NAMES[0], BOT_NAMES[1], BOT_NAMES[2]], [params.name]);
  const target = Math.min(3, Math.max(1, Number(params.target) || 1));
  const { state, saveStatus, bid, pickRang, reveal, play, nextHand, restart } = useRangGame(players, target);

  const [selected, setSelected] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'leave' | 'restart' | null>(null);
  const [revealBanner, setRevealBanner] = useState(false);
  const [collectBanner, setCollectBanner] = useState<{ team: number; count: number; key: number } | null>(null);

  const myTurn = state.phase === 'playing' && state.turn === HUMAN;
  const legal = useMemo(() => new Set(legalCards(state, HUMAN).map((c) => c.id)), [state]);
  const myHand = state.hands[HUMAN];
  const iAmBidder = state.bidder === HUMAN;
  const knownTrump = state.revealed || iAmBidder ? state.rang : null;
  const winner = state.phase === 'trickComplete' ? currentWinner(state) : null;
  const lastResult = state.history[state.history.length - 1] ?? null;

  // Clear any lifted card when the turn moves on.
  useEffect(() => setSelected(null), [state.turn, state.phase]);

  // Flash the "rang revealed" banner when the trump becomes public during play.
  useEffect(() => {
    if (!state.revealed || state.phase === 'handOver' || state.phase === 'bidding') return;
    setRevealBanner(true);
    const t = setTimeout(() => setRevealBanner(false), 1900);
    return () => clearTimeout(t);
  }, [state.revealed]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!state.lastCollect) return;
    setCollectBanner({ ...state.lastCollect, key: Date.now() });
    const t = setTimeout(() => setCollectBanner(null), 1500);
    return () => clearTimeout(t);
  }, [state.lastCollect]);

  const onCardPress = (card: Card) => {
    if (!myTurn || !legal.has(card.id)) return;
    if (selected === card.id) {
      setSelected(null);
      play(card.id);
    } else {
      setSelected(card.id);
    }
  };

  const status = (): { text: string; highlight?: boolean } => {
    const name = (s: SeatId) => state.players[s];
    switch (state.phase) {
      case 'bidding':
        return { text: `${name(state.bidTurn)} is thinking about a bid…` };
      case 'chooseRang':
        return { text: `${name(state.bidder!)} is secretly choosing the rang…` };
      case 'playing':
        if (myTurn) {
          return {
            text: selected ? 'Tap the card again to play it' : state.trick.length ? 'Your turn: follow suit if you can' : 'Your lead: play any card',
            highlight: true,
          };
        }
        return { text: `${name(state.turn)} is playing…` };
      case 'trickComplete':
        return { text: `${name(winner!)} takes the trick`, highlight: teamOf(winner!) === 0 };
      default:
        return { text: '' };
    }
  };

  const decided = decidedTeam(state);
  const bidTeam = state.bidder !== null ? teamOf(state.bidder) : null;
  const showBids = state.phase === 'bidding' || state.phase === 'chooseRang';
  const rangHidden = state.bidder !== null && state.rang !== null && !state.revealed;

  const seatProps = (seat: SeatId) => ({
    name: state.players[seat],
    team: teamOf(seat),
    cardsLeft: state.hands[seat].length,
    active: (state.phase === 'bidding' && state.bidTurn === seat) || (state.phase === 'playing' && state.turn === seat) || (state.phase === 'chooseRang' && state.bidder === seat),
    isBidder: state.bidder === seat,
    isDealer: state.dealer === seat,
    bid: state.bids[seat],
    showBid: showBids,
    hiddenRang: rangHidden && state.bidder === seat,
  });

  return (
    <LinearGradient colors={[colors.bgDeep, colors.bg]} style={styles.flex}>
      <SafeAreaView style={[styles.flex, styles.column]} edges={['top', 'bottom']}>
        {/* ---------- header */}
        <View style={styles.header}>
          <Pressable onPress={() => (state.matchOver ? goHome() : setConfirm('leave'))} style={styles.iconBtn} hitSlop={8} accessibilityLabel="Leave game">
            <Text style={styles.iconText}>‹</Text>
          </Pressable>
          <View style={styles.headerMid}>
            <Text style={styles.headerTitle}>Hand {state.handNumber}</Text>
            <Text style={styles.headerSub}>
              first to {state.target} · <Text style={{ color: colors.us }}>{state.handsWon[0]}</Text> –{' '}
              <Text style={{ color: colors.them }}>{state.handsWon[1]}</Text>
            </Text>
          </View>
          <Pressable onPress={() => setConfirm('restart')} style={styles.iconBtn} hitSlop={8} accessibilityLabel="Restart match">
            <Text style={[styles.iconText, { fontSize: 20 }]}>↻</Text>
          </Pressable>
        </View>

        {/* Scrolls only on very short screens (e.g. small laptop browsers); phones fit without scrolling. */}
        <ScrollView style={styles.flex} contentContainerStyle={styles.scrollBody} bounces={false} showsVerticalScrollIndicator={false}>
        {/* ---------- scoreboard */}
        <View style={styles.board}>
          <ScoreBox label="Your team" value={state.teamTricks[0]} team={0} role={bidTeam === null ? '' : bidTeam === 0 ? `needs ${state.bid}` : `needs ${14 - state.bid}`} />
          <View style={styles.contract}>
            <Text style={styles.contractLabel}>RANG</Text>
            {state.rang === null ? (
              <Text style={styles.contractValue}>—</Text>
            ) : knownTrump ? (
              <Animated.Text key={`${state.revealed}`} entering={ZoomIn} style={[styles.contractSuit, { color: knownTrump === 'H' || knownTrump === 'D' ? colors.them : colors.text }]}>
                {SUIT_SYMBOL[knownTrump]}
                {!state.revealed && <Text style={styles.secret}> secret</Text>}
              </Animated.Text>
            ) : (
              <Text style={styles.contractValue}>?</Text>
            )}
            <Text style={styles.contractSub}>
              {state.bidder !== null ? `${state.players[state.bidder]} · bid ${state.bid}` : 'bidding'}
            </Text>
          </View>
          <ScoreBox label="Opponents" value={state.teamTricks[1]} team={1} role={bidTeam === null ? '' : bidTeam === 1 ? `needs ${state.bid}` : `needs ${14 - state.bid}`} />
        </View>
        <View style={styles.subBoard}>
          <Text style={styles.subText}>Trick {Math.min(state.trickNumber, 13)}/13</Text>
          {state.revealed && state.phase !== 'handOver' && (
            <Text style={styles.subText}>
              Pile: <Text style={{ color: colors.gold, fontWeight: '800' }}>{state.pile}</Text> · win 2 in a row to collect
            </Text>
          )}
          {decided !== null && state.phase !== 'handOver' && (
            <Animated.Text entering={FadeIn} style={[styles.subText, { color: teamColor(decided), fontWeight: '800' }]}>
              {decided === 0 ? 'Your team has secured the hand!' : 'Opponents have secured the hand'}
            </Animated.Text>
          )}
        </View>

        {/* ---------- table */}
        <View style={styles.tableWrap}>
          <LinearGradient colors={[colors.tableTop, colors.tableBottom]} style={styles.table}>
            <View style={styles.topSeat}>
              <Seat {...seatProps(2)} />
            </View>
            <View style={styles.midRow}>
              <Seat {...seatProps(1)} />
              <TrickArea trick={state.trick} winner={winner} pile={state.pile} revealed={state.revealed} />
              <Seat {...seatProps(3)} />
            </View>
            <View style={styles.meRow}>
              {showBids && state.bids[HUMAN] !== null && (
                <Animated.View entering={ZoomIn} style={[styles.myBid, state.bids[HUMAN] !== 'pass' && { backgroundColor: colors.gold }]}>
                  <Text style={[styles.myBidText, state.bids[HUMAN] !== 'pass' && { color: colors.bgDeep }]}>
                    You: {state.bids[HUMAN] === 'pass' ? 'Pass' : `Bid ${state.bids[HUMAN]}`}
                  </Text>
                </Animated.View>
              )}
              {iAmBidder && state.rangCard && !state.revealed && (
                <Text style={styles.secretNote}>
                  Your hidden rang card is outlined in gold
                </Text>
              )}
            </View>
            {revealBanner && state.rangCard && state.revealedBy !== null && (
              <RevealBanner card={state.rangCard} by={state.players[state.revealedBy]} />
            )}
            {collectBanner && <CollectBanner key={collectBanner.key} team={collectBanner.team} count={collectBanner.count} />}
          </LinearGradient>
        </View>

        {/* ---------- actions + hand */}
        <View style={styles.bottom}>
          {state.phase === 'bidding' && state.bidTurn === HUMAN ? (
            <BidPanel minBid={state.highBid === null ? MIN_BID : state.highBid + 1} onBid={bid} />
          ) : state.phase === 'chooseRang' && iAmBidder ? (
            <RangPicker hand={myHand} onPick={pickRang} />
          ) : (
            <>
              {canReveal(state, HUMAN) && <RevealButton onReveal={reveal} isBidder={iAmBidder} />}
              <StatusLine {...status()} />
            </>
          )}
          <Hand
            cards={myHand}
            playableIds={myTurn ? legal : new Set(myHand.map((c) => c.id))}
            selectedId={selected}
            trump={knownTrump}
            rangCardId={iAmBidder && !state.revealed ? state.rangCard?.id ?? null : null}
            onCardPress={onCardPress}
          />
        </View>
        </ScrollView>
      </SafeAreaView>

      <ResultModal
        visible={state.phase === 'handOver'}
        result={lastResult}
        players={state.players}
        handsWon={state.handsWon}
        target={state.target}
        matchOver={state.matchOver}
        saveStatus={saveStatus}
        onNext={nextHand}
        onReplay={restart}
        onHome={() => goHome()}
        onHistory={() => router.replace('/history')}
      />

      <Modal visible={confirm !== null} transparent animationType="fade" onRequestClose={() => setConfirm(null)}>
        <View style={styles.confirmBackdrop}>
          <Animated.View entering={ZoomIn.springify()} style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>{confirm === 'leave' ? 'Leave this match?' : 'Restart the match?'}</Text>
            <Text style={styles.confirmText}>The current match will be lost and not saved to history.</Text>
            <View style={styles.confirmRow}>
              <GameButton small variant="ghost" label="Cancel" onPress={() => setConfirm(null)} style={styles.flex} />
              <GameButton
                small
                variant="danger"
                label={confirm === 'leave' ? 'Leave' : 'Restart'}
                onPress={() => {
                  const action = confirm;
                  setConfirm(null);
                  if (action === 'leave') goHome();
                  else restart();
                }}
                style={styles.flex}
              />
            </View>
          </Animated.View>
        </View>
      </Modal>
    </LinearGradient>
  );
}

function ScoreBox({ label, value, team, role }: { label: string; value: number; team: number; role: string }) {
  return (
    <View style={[styles.scoreBox, { borderColor: teamColor(team) }]}>
      <Animated.Text key={value} entering={ZoomIn.springify()} style={[styles.scoreValue, { color: teamColor(team) }]}>
        {value}
      </Animated.Text>
      <Text style={styles.scoreLabel}>{label}</Text>
      {!!role && <Text style={styles.scoreRole}>{role}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  column: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: 4 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { color: colors.text, fontSize: 26, fontWeight: '700', marginTop: -2 },
  headerMid: { flex: 1, alignItems: 'center' },
  headerTitle: { color: colors.text, fontSize: 17, fontWeight: '900' },
  headerSub: { color: colors.textDim, fontSize: 12 },
  board: { flexDirection: 'row', alignItems: 'stretch', gap: 8, paddingHorizontal: 12, marginTop: 10 },
  scoreBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    paddingVertical: 6,
  },
  scoreValue: { fontSize: 26, fontWeight: '900' },
  scoreLabel: { color: colors.text, fontSize: 12, fontWeight: '700' },
  scoreRole: { color: colors.textMuted, fontSize: 10 },
  contract: {
    flex: 1.1,
    backgroundColor: colors.surfaceHigh,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  contractLabel: { color: colors.gold, fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  contractValue: { color: colors.text, fontSize: 26, fontWeight: '900' },
  contractSuit: { fontSize: 26, fontWeight: '900' },
  secret: { fontSize: 10, color: colors.goldSoft, fontWeight: '700' },
  contractSub: { color: colors.textDim, fontSize: 10 },
  subBoard: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 10, marginTop: 6, paddingHorizontal: 12 },
  subText: { color: colors.textDim, fontSize: 12 },
  scrollBody: { flexGrow: 1 },
  tableWrap: { flex: 1, minHeight: 330, paddingHorizontal: 10, paddingVertical: 8 },
  table: {
    flex: 1,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: colors.tableRim,
    justifyContent: 'space-between',
    paddingVertical: 10,
    overflow: 'hidden',
  },
  topSeat: { alignItems: 'center' },
  midRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 },
  meRow: { alignItems: 'center', minHeight: 26, gap: 4 },
  myBid: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, backgroundColor: colors.surfaceHigh },
  myBidText: { color: colors.textDim, fontWeight: '800', fontSize: 12 },
  secretNote: { color: colors.goldSoft, fontSize: 11, fontWeight: '600' },
  bottom: { paddingBottom: 4 },
  confirmBackdrop: { flex: 1, backgroundColor: 'rgba(5,2,12,0.75)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  confirmCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
  },
  confirmTitle: { color: colors.text, fontSize: 19, fontWeight: '900' },
  confirmText: { color: colors.textDim, marginTop: 6 },
  confirmRow: { flexDirection: 'row', gap: 10, marginTop: 18 },
});
