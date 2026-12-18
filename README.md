# CHEL Lobby Scout

Scouts CHEL lobbies and gives you info on the match. A phone app for iPhone and Android.

**Stats are sample data.** Clubs and players in `src/data/sample.ts` are made up. Your saved results, notes and teammates are real and stay on your phone.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npx expo start
```

Open **Expo Go** on your phone and scan the QR code, with the phone and computer on the same Wi-Fi. Press `w` in the terminal to open it in a browser instead.

In Expo Go you type the names. **Reading names from a photo needs a development build**, because Expo Go doesn't include the text reader:

```bash
npx expo run:android                                      # Android Studio
npx expo run:ios                                          # Mac with Xcode
npx eas-cli@latest build --profile development            # Expo's cloud; run `eas build:configure` first
```

Photos are read on the phone and never uploaded.

## Check it

```bash
npm test
npm run typecheck
```

## Where things are

| Path | What it does |
|---|---|
| `src/app/` | Screens |
| `src/lib/analysis.ts` | Grades, win estimate, head-to-head, game plan |
| `src/lib/lobby.ts` | Turns photo text into gamertags and a club |
| `src/lib/store.ts` | Saved data, backups and merging |
| `src/data/source.ts` | The one place stats come from |

## Adding live stats

Write a `StatsSource` (see `src/data/source.ts`) and change the `stats` line. Nothing else depends on where stats come from, except that `searchPlayers('')` and `searchClubs('')` return every known name for matching photo text. A live source can return `[]` there, and scanned names then go to the "tap to add" list.

EA's stats feed is unofficial and EA's rules ban automated access, so get EA's answer first. Look things up only when the user asks, and don't poll.

Not affiliated with or endorsed by Electronic Arts or the NHL.
