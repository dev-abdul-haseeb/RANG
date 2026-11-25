// The local player profile: a random id (used to find your games in
// Firestore) and your display name. Both are kept in AsyncStorage.
import AsyncStorage from '@react-native-async-storage/async-storage';

const ID_KEY = 'rang.playerId';
const NAME_KEY = 'rang.playerName';

function randomId() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let id = '';
  for (let i = 0; i < 20; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

export async function getPlayerId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(ID_KEY);
    if (existing) return existing;
    const id = randomId();
    await AsyncStorage.setItem(ID_KEY, id);
    return id;
  } catch {
    return 'guest';
  }
}

export async function getPlayerName(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(NAME_KEY)) ?? '';
  } catch {
    return '';
  }
}

export async function setPlayerName(name: string) {
  try {
    await AsyncStorage.setItem(NAME_KEY, name.trim());
  } catch {
    // Not critical: the name is only a convenience.
  }
}
