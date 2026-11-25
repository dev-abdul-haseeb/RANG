// Score history (bonus task). Every finished match is saved to Cloud Firestore
// in the `rangMatches` collection, and also cached on the device so the
// History screen works offline or before Firebase is configured.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, doc, getDocs, limit, query, serverTimestamp, setDoc, where } from 'firebase/firestore';
import { HandResult, Suit, Team } from '../game/types';
import { getDb, MATCHES_COLLECTION } from './firebase';
import { getPlayerId } from './profile';

const LOCAL_KEY = 'rang.history';
const NETWORK_TIMEOUT = 8000;

/** Resolves with the promise's value, or rejects if it takes too long (e.g. offline). */
function withTimeout<T>(promise: Promise<T>, ms = NETWORK_TIMEOUT): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('Network timeout')), ms);
    promise.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e) => {
        clearTimeout(t);
        reject(e);
      }
    );
  });
}

export interface HandRecord {
  bidderName: string;
  bidTeam: Team;
  bid: number;
  rang: Suit;
  tricks: [number, number];
  winnerTeam: Team;
}

export interface MatchRecord {
  id: string;
  playerId: string;
  playerName: string;
  partnerName: string;
  opponents: string[];
  target: number;
  handsWon: [number, number];
  won: boolean;
  hands: HandRecord[];
  playedAt: number; // milliseconds since epoch
  synced?: boolean; // true when the record is stored in Firestore
}

export interface HistoryResult {
  records: MatchRecord[];
  source: 'cloud' | 'device';
  error?: string;
}

export function buildRecord(
  players: string[],
  target: number,
  handsWon: [number, number],
  history: HandResult[]
): Omit<MatchRecord, 'id' | 'playerId'> {
  return {
    playerName: players[0],
    partnerName: players[2],
    opponents: [players[1], players[3]],
    target,
    handsWon,
    won: handsWon[0] > handsWon[1],
    hands: history.map((h) => ({
      bidderName: players[h.bidder],
      bidTeam: h.bidTeam,
      bid: h.bid,
      rang: h.rang,
      tricks: h.tricks,
      winnerTeam: h.winnerTeam,
    })),
    playedAt: Date.now(),
  };
}

async function readLocal(): Promise<MatchRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as MatchRecord[]) : [];
  } catch {
    return [];
  }
}

async function writeLocal(records: MatchRecord[]) {
  try {
    await AsyncStorage.setItem(LOCAL_KEY, JSON.stringify(records.slice(0, 100)));
  } catch {
    // Storage full or unavailable: ignore, the cloud copy is the main one.
  }
}

/** Saves a finished match. Returns where it ended up. */
export async function saveMatch(data: Omit<MatchRecord, 'id' | 'playerId'>): Promise<'cloud' | 'device'> {
  const playerId = await getPlayerId();
  const record: MatchRecord = { ...data, playerId, id: `local-${data.playedAt}`, synced: false };

  const db = getDb();
  if (db) {
    // The document id is created on the device, so if an offline write syncs
    // later, the History screen can match it to the local copy (no duplicates).
    const ref = doc(collection(db, MATCHES_COLLECTION));
    record.id = ref.id;
    try {
      const { id: _id, synced: _synced, ...payload } = record;
      await withTimeout(setDoc(ref, { ...payload, createdAt: serverTimestamp() }));
      record.synced = true;
    } catch (e) {
      // Offline or slow: Firestore keeps the write queued and sends it later.
      console.warn('Firestore save not confirmed, kept on device', e);
    }
  }
  const local = await readLocal();
  await writeLocal([record, ...local]);
  return record.synced ? 'cloud' : 'device';
}

/** Loads this player's past matches, newest first. */
export async function loadHistory(): Promise<HistoryResult> {
  const local = await readLocal();
  const db = getDb();
  if (!db) return { records: local, source: 'device' };

  try {
    const playerId = await getPlayerId();
    const q = query(collection(db, MATCHES_COLLECTION), where('playerId', '==', playerId), limit(100));
    const snap = await withTimeout(getDocs(q));
    const cloud: MatchRecord[] = snap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        playerId: v.playerId,
        playerName: v.playerName,
        partnerName: v.partnerName,
        opponents: v.opponents ?? [],
        target: v.target,
        handsWon: v.handsWon,
        won: v.won,
        hands: v.hands ?? [],
        playedAt: v.playedAt,
        synced: true,
      };
    });
    // Include device-only games that never reached the cloud (e.g. played offline).
    const cloudIds = new Set(cloud.map((r) => r.id));
    const unsynced = local.filter((r) => !r.synced && !cloudIds.has(r.id));
    const records = [...cloud, ...unsynced].sort((a, b) => b.playedAt - a.playedAt);
    return { records, source: 'cloud' };
  } catch (e) {
    return { records: local, source: 'device', error: e instanceof Error ? e.message : String(e) };
  }
}
