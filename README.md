# CHEL Lobby Scout

Scouts CHEL lobbies and gives you info on the match. A phone app for iPhone and Android.

After each match, take a photo of the **Player Summary** screen. The app reads the score and every player's goals, assists and saves from it. Next time you meet that club, it shows your record, notes and what their players have done. It never connects to EA.

**Gamertags, player results, notes and photos stay on the phone.** Club names, scores, overtime and dates can be shared, but only if the user says yes.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npx expo start
```

Open **Expo Go** on your phone and scan the QR code, with the phone and computer on the same Wi-Fi. Press `w` in the terminal to open it in a browser instead.

## How photos are read

`assets/reader.html` holds a small text-reading engine that runs on the phone in a hidden web view, also in Expo Go. Its security policy blocks all connections, so a photo can't leave the phone.

Reading takes two passes. The first finds the table headers and gamertags, which show how the photo is tilted. The second reads each number again at its exact spot. Goals are checked against the score, and saves against the save percentage.

The layouts of both screens come from **NHL 26**. If NHL 27 moves things, the numbers to change are at the top of `src/lib/summary.ts` and in `readLobby` in `src/lib/lobby.ts`.

To change or update the engine, edit `tools/reader/` and run `node tools/reader/build.mjs`. It uses [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) (MIT, Microsoft) and [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) models (Apache 2.0).

## Check it

```bash
npm test
npm run typecheck
```

## Where things are

| Path | What it does |
|---|---|
| `src/app/` | Screens |
| `src/ui/palette.ts` | Light, dark and scoreboard colours. Tests check they stay readable |
| `src/ui/rink.tsx` | Hockey elements: rink header, scoreboard, crests, pucks, jersey |
| `src/lib/analysis.ts` | Records, clubs and players met, player totals |
| `src/lib/summary.ts` | Turns a photo of the score screen into scores and player results |
| `src/lib/lobby.ts` | Turns a photo of the lobby into gamertags and a club |
| `src/ui/Reader.tsx` | Runs the text reader |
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
