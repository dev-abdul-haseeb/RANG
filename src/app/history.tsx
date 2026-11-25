// Score history (bonus task). Lists past matches loaded from Cloud Firestore
// (or from the device when offline), with summary stats and per-hand details.
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import GameButton from '../components/GameButton';
import { SUIT_SYMBOL } from '../game/deck';
import { HistoryResult, loadHistory, MatchRecord } from '../services/history';
import { colors, MAX_CONTENT_WIDTH, radius, teamColor } from '../theme';

function formatDate(ms: number) {
  const d = new Date(ms);
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

const formatName = (target: number) => (target === 1 ? 'Quick game' : `Best of ${target * 2 - 1}`);

function MatchCard({ match, index }: { match: MatchRecord; index: number }) {
  const [open, setOpen] = useState(false);
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 60).springify()} layout={LinearTransition} style={styles.card}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityLabel="Show hand details">
        <View style={styles.cardTop}>
          <View style={[styles.badge, { backgroundColor: match.won ? colors.success : colors.danger }]}>
            <Text style={styles.badgeText}>{match.won ? 'WIN' : 'LOSS'}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.cardTitle}>{formatName(match.target)}</Text>
            <Text style={styles.cardDate}>
              {formatDate(match.playedAt)} {match.synced ? '· ☁ cloud' : '· device'}
            </Text>
          </View>
          <Text style={styles.score}>
            <Text style={{ color: colors.us }}>{match.handsWon[0]}</Text>
            <Text style={{ color: colors.textMuted }}> – </Text>
            <Text style={{ color: colors.them }}>{match.handsWon[1]}</Text>
          </Text>
          <Text style={styles.chevron}>{open ? '▴' : '▾'}</Text>
        </View>
        <Text style={styles.teams}>
          {match.playerName} & {match.partnerName} vs {match.opponents.join(' & ')}
        </Text>
      </Pressable>
      {open && (
        <View style={styles.hands}>
          {match.hands.map((h, i) => (
            <Animated.View key={i} entering={FadeInUp.delay(i * 50)} style={styles.handRow}>
              <Text style={styles.handNum}>#{i + 1}</Text>
              <Text style={styles.handText}>
                {h.bidderName} bid {h.bid} {SUIT_SYMBOL[h.rang]}
              </Text>
              <Text style={styles.handTricks}>
                <Text style={{ color: colors.us }}>{h.tricks[0]}</Text>
                <Text style={{ color: colors.textMuted }}>–</Text>
                <Text style={{ color: colors.them }}>{h.tricks[1]}</Text>
              </Text>
              <View style={[styles.dot, { backgroundColor: teamColor(h.winnerTeam) }]} />
            </Animated.View>
          ))}
        </View>
      )}
    </Animated.View>
  );
}

export default function HistoryScreen() {
  const [data, setData] = useState<HistoryResult | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    setData(await loadHistory());
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const records = data?.records ?? [];
  const wins = records.filter((r) => r.won).length;
  const handsWon = records.reduce((n, r) => n + r.handsWon[0], 0);
  const handsPlayed = records.reduce((n, r) => n + r.hands.length, 0);
  const rate = records.length ? Math.round((wins / records.length) * 100) : 0;

  const header = (
    <View>
      <View style={styles.sourceRow}>
        <Text style={styles.source}>{data?.source === 'cloud' ? '☁ Synced with Cloud Firestore' : 'Saved on this device only'}</Text>
      </View>
      {data?.error && <Text style={styles.error}>Cloud unavailable: {data.error}</Text>}
      <View style={styles.stats}>
        <Stat label="Matches" value={String(records.length)} />
        <Stat label="Wins" value={String(wins)} color={colors.success} />
        <Stat label="Win rate" value={`${rate}%`} color={colors.gold} />
        <Stat label="Hands" value={`${handsWon}/${handsPlayed}`} color={colors.us} />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={styles.iconBtn} hitSlop={8} accessibilityLabel="Back">
          <Text style={styles.iconText}>‹</Text>
        </Pressable>
        <Text style={styles.title}>Score History</Text>
        <View style={{ width: 40 }} />
      </View>

      {data === null ? (
        <ActivityIndicator color={colors.gold} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={records}
          keyExtractor={(m) => m.id}
          renderItem={({ item, index }) => <MatchCard match={item} index={index} />}
          ListHeaderComponent={header}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={load} tintColor={colors.gold} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>♠ ♥ ♦ ♣</Text>
              <Text style={styles.emptyText}>No matches yet. Finish a match and it will show up here.</Text>
              <GameButton label="Play now" onPress={() => router.replace('/')} style={{ marginTop: 16 }} />
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

function Stat({ label, value, color = colors.text }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 6, width: '100%', maxWidth: MAX_CONTENT_WIDTH + 80, alignSelf: 'center' },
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
  title: { color: colors.gold, fontSize: 20, fontWeight: '900' },
  list: { padding: 14, paddingBottom: 40, gap: 10, width: '100%', maxWidth: MAX_CONTENT_WIDTH + 80, alignSelf: 'center' },
  sourceRow: { alignItems: 'center', marginBottom: 8 },
  source: { color: colors.textDim, fontSize: 12, fontWeight: '700' },
  error: { color: colors.danger, fontSize: 11, textAlign: 'center', marginBottom: 8 },
  stats: { flexDirection: 'row', gap: 8, marginBottom: 6 },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    alignItems: 'center',
  },
  statValue: { fontSize: 20, fontWeight: '900' },
  statLabel: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  badge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  badgeText: { color: colors.bgDeep, fontWeight: '900', fontSize: 12 },
  cardTitle: { color: colors.text, fontWeight: '800', fontSize: 15 },
  cardDate: { color: colors.textMuted, fontSize: 11 },
  score: { fontSize: 22, fontWeight: '900' },
  chevron: { color: colors.textMuted, fontSize: 14, marginLeft: 2 },
  teams: { color: colors.textDim, fontSize: 12, marginTop: 8 },
  hands: { marginTop: 10, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8, gap: 6 },
  handRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  handNum: { color: colors.textMuted, width: 24, fontSize: 12 },
  handText: { color: colors.text, flex: 1, fontSize: 13 },
  handTricks: { fontWeight: '800', fontSize: 13 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  empty: { alignItems: 'center', marginTop: 50, paddingHorizontal: 20 },
  emptyIcon: { color: colors.gold, fontSize: 30, letterSpacing: 6 },
  emptyText: { color: colors.textDim, textAlign: 'center', marginTop: 10 },
});
