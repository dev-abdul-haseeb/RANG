// Shared colours and spacing. The look is a royal "midnight & gold" palace
// table, built to be different from the original site's green felt.

export const colors = {
  bg: '#120A1F',
  bgDeep: '#0A0614',
  surface: '#1F1433',
  surfaceHigh: '#2B1D45',
  border: '#3C2A5E',
  tableTop: '#3B1240',
  tableBottom: '#1E0E36',
  tableRim: '#C9A14A',
  gold: '#F2C14E',
  goldSoft: '#F7DB8F',
  text: '#F6F0FF',
  textDim: '#B7A8D1',
  textMuted: '#7E6F99',
  us: '#2EC4B6', // your team
  them: '#FF6B6B', // opponents
  cardFace: '#FFF8EC',
  cardRed: '#D7263D',
  cardBlack: '#221B33',
  cardBackA: '#5B2A86',
  cardBackB: '#2D1457',
  success: '#5BD68A',
  danger: '#FF5A5F',
};

export const radius = { sm: 8, md: 14, lg: 22, xl: 30 };

/** Widest the game column gets on tablets / desktop browsers (kept phone-like and centred). */
export const MAX_CONTENT_WIDTH = 560;

export const teamColor = (team: number) => (team === 0 ? colors.us : colors.them);
