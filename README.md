# CHEL Lobby Scout

Scouts CHEL lobbies and gives you info on the match. A phone app for iPhone and Android.

You save the score after each match. Next time you meet that club, the app shows your record, notes and the players you've faced. It never connects to EA.

**Gamertags, notes and photos stay on the phone.** Club names, scores, overtime and dates can be shared, but only if the user says yes.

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
| `src/lib/analysis.ts` | Records, clubs met, players met |
| `src/lib/lobby.ts` | Turns photo text into gamertags and a club |
| `src/lib/store.ts` | Saved data, backups and merging |
| `src/lib/sharing.ts` | What may be uploaded, and when. `SharedGame` is the full list |
| `src/lib/server.ts` | Connection to Supabase |
| `supabase/migrations/` | The shared database and its access rules |

## Turning on sharing

Until this is done, the app hides everything about sharing.

1. Create a Supabase project and run the files in `supabase/migrations/`.
2. Turn on **anonymous sign-ins** in the project's authentication settings.
3. Copy `.env.example` to `.env.local`, fill in the two values and restart `npx expo start`.

If you change what is shared, change `SharedGame` and the consent text in `src/ui/Sharing.tsx` together, and ask users again.

Not affiliated with or endorsed by Electronic Arts or the NHL.
