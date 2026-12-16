# Rang: Hidden Trump Card Game (React Native / Expo)

A mobile version of **Rang**, the 4-player team trick-taking game with bidding and a
hidden trump suit (the *rang*). You play with a computer partner against two computer
opponents. The rules follow the [SuitSaga Arena Rang rules](https://502-game.vercel.app/rang-rules).
The UI is an original design built for this app.

## Run it

```bash
npm install
npx expo start        # scan the QR code with Expo Go, or press a / w
```

## Score history (bonus: Cloud Firestore)

Every finished match is saved to the Firestore collection `rangMatches` of the Firebase
project `rang-88400`. The **Score History** screen shows your past matches, wins, win rate and
the details of each hand.

- The Firebase web config lives in [`.env`](.env). These values are public identifiers, not
  secrets; data access is controlled by [`firestore.rules`](firestore.rules).
- Every match is also cached on the device. If you're offline, the save finishes on the device
  and Firestore sends it when the connection returns (no duplicates).
- To use a different Firebase project, change `.env` (or override it in `.env.local`).

## Go live

### Web (Vercel)

Import the GitHub repo in Vercel and click **Deploy**. Nothing else to set:
[`vercel.json`](vercel.json) holds the build command (`expo export --platform web`), the output
folder (`dist`), the single-page-app rewrite and cache headers. The Firebase config comes from
the committed `.env`.

The layout is a centred, phone-width column on tablets and desktops. On very short browser
windows the game page scrolls instead of squashing the table.

### Web (Firebase Hosting, alternative)

```bash
npx firebase-tools login          # once
npm run deploy:web                # builds to dist/ and deploys hosting
```

The site goes to `https://rang-88400.web.app`. `npm run deploy:rules` publishes `firestore.rules`.

### Android (EAS Build)

```bash
npx eas-cli@latest login          # once, with your Expo account
npx eas-cli@latest init           # once, links the project to your Expo account
npm run build:apk                 # installable APK for testing / sharing
npm run build:android             # .aab for the Google Play Store
```

App ids: Android `com.devabdulhaseeb.rang`, iOS `com.devabdulhaseeb.rang`.

## Useful scripts

| Script | What it does |
| --- | --- |
| `npm start` | Dev server (Expo Go) |
| `npm run typecheck` | TypeScript check |
| `npm run doctor` | Expo project health check |
| `npm run build:web` | Production web build into `dist/` |

## Game rules (as implemented)

- 4 players, 2 teams; partners sit opposite. One 52-card deck, aces high, 13 tricks.
- **Bidding:** everyone sees 5 cards. Starting left of the dealer, each player bids once
  (8–13, higher than the current bid) or passes. If all pass, the first player must play 8.
- **Rang:** the bidder picks a suit they hold. Their highest card of that suit is marked as
  the face-down rang card. Nobody else knows the rang. Then everyone is dealt up to 13 cards.
- **Play:** the bidder leads. You must follow the led suit if you can. While the rang is
  hidden, the highest card of the led suit wins.
- **Reveal:** the bidder may reveal at any time. Any other player may reveal on their turn when
  they cannot follow suit. After that, any rang card beats all other suits.
- **Two in a row:** before the reveal, each trick goes straight to the winning team. After the
  reveal, tricks pile up in the middle. When the same player wins two tricks in a row, their team
  collects the whole pile, and a fresh pair is needed for the next collection. Tricks still waiting
  after the 13th trick go to the team that won the last trick.
- **Winning:** the bidding team wins the hand if it takes at least its bid. Otherwise the
  defenders win. A match is 1 hand (Quick), or first to 2 or 3 hands.

## Project structure

| File | Purpose |
| --- | --- |
| `src/game/types.ts` | Card, seat, phase and game-state types |
| `src/game/deck.ts` | Deck creation, shuffle, sorting, labels, seat/team helpers |
| `src/game/engine.ts` | **All game rules** as a pure reducer: dealing, bidding, rang, legal moves, reveal, trick winner, pile collection, hand and match end |
| `src/game/ai.ts` | Computer players: bidding, rang choice, reveal decisions and card play. They only use information their seat would know |
| `src/hooks/useRangGame.ts` | Connects the engine to React: runs AI turns on timers, collects tricks, haptics, saves the match |
| `src/app/_layout.tsx` | Expo Router stack navigator |
| `src/app/index.tsx` | Home screen: animated logo, name, match length |
| `src/app/game.tsx` | Game table: scoreboard, seats, trick area, action panel, hand, dialogs |
| `src/app/history.tsx` | Score history screen with stats and expandable hand details |
| `src/components/*` | Playing card, hand, seat, trick area, buttons, bid and rang panels, banners, result modal |
| `src/services/firebase.ts` | Firebase/Firestore initialisation from `EXPO_PUBLIC_FIREBASE_*` env vars |
| `src/services/history.ts` | Save and load match history (Firestore and a device cache) |
| `src/services/profile.ts` | Player id and name stored in AsyncStorage |
| `src/theme.ts` | Colours and radii |

## Animations

Built with **react-native-reanimated**: dealing cards (`FadeInDown` with stagger), cards sliding
in from each player's side and flying to the trick winner, a spring lift on the selected card,
a pulsing turn ring, a 3D flip when the rang is revealed, a pop-in when the pile is collected,
falling suit symbols on a win, and springy buttons.
Built by me and [Saad Ahmad](https://github.com/SaadAhmad17-bit)
