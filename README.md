# Konoha Clash

A 1v1 Naruto card battler. Hold two of three locations after six turns. Both players choose at once, then the cards flip.

    npm install
    npm start          # http://localhost:3000
    npm test           # rule checks plus 4000 random matches
    npm run balance    # CPU vs CPU with the starter bingo books

The game that used to live in this repo, Shinobi Showdown, is on the `shinobi-showdown` branch.

| File | What it holds |
| --- | --- |
| `src/cards.js` | Every card, transformed form, Summon, location, starter bingo book and match setting. Change numbers here. |
| `src/cards.js`, `JUTSU` | The name of each card's Jutsu. |
| `src/engine.js` | The rules. New Jutsu go in `REVEAL`, `compute`, `destroy`, `activate` or the end of `reveal`. |
| `src/ai.js` | The CPU opponent. |
| `src/accounts.js` | Sign-in and saved bingo books. |
| `server.js` | Rooms, reconnects and match flow. |
| `public/app.js` | Menus, battle screen, card pop-up and turn log. |
| `public/fx.js` | Battle animations. Each Jutsu's symbol, colour and motion is one line in `FX`. |

**Turn timer:** off by default. Set the `TURN_SECONDS` environment variable (for example `60`), or `turnSeconds` in `src/cards.js`, to turn it on.

## Rulings

- A friend room holds up to 8. The host begins, the first two in line play, and everyone else watches from either player's side, hand included. The loser goes to the back of the line.
- Whoever is winning flips first: more locations, then total Combat Power, then a coin flip.
- Moves happen before any card flips. A moved card can go to a location where cards can't be played.
- Kakuzu and Deidara destroy your weakest other card. Ties go to the most recent one.
- Haku moves the last card you played at another location. Summons don't count.
- Kakashi copies the last On Reveal Jutsu used by anyone except another Kakashi.
- Shisui's Substitution means he wasn't destroyed, so Kakuzu and Deidara get nothing from it.
- Kimimaro transforms the first time he's discarded. After that he can be discarded for good.
- A Wood Wall takes up a slot but never counts as that player's own card.
- If a mission is tied, higher total Combat Power wins it. A match has one mission at most.
- Each deck has up to 3 preferred locations (`places`), with one mission at most. Random ones fill any gaps. The match uses 3 of the 6, so a location both players picked is twice as likely.
- Genjutsu only changes what the opponent sees. The server never sends them the real card or number. The CPU isn't fooled by it.
- Hiashi also protects your Ongoing cards from locations.

## Art

Drop files in `public/img` (png, webp, jpg or svg) named after the card, for example `hanabi.png` or `shadow-clone.png`. Capitals, spaces and dashes don't matter, and an uploaded png or jpg replaces the picture that ships with the game. Keep them near 420 pixels wide.

Chakra nature symbols work the same way: `fire.webp`, `wind.webp` and so on. To add a nature, add it to `NATURES` in `src/cards.js` and upload a picture with the same name.

Location pictures: upload one named after the location (`Hidden Leaf Village.webp`) and it replaces the drawn symbol. Wide pictures around 1000 pixels across work best. Their framing is in the studio too, with one setting for phones and one for computers.

Team symbols are set in `TEAMS` in `src/cards.js`, which names the picture each team uses.

The picture's position and zoom on the small and full card live in `src/frames.json`. They are set in the framing studio, a Claude artifact whose source is in `tools/framing-studio`. Card order is `ROSTER` in `src/cards.js`.

## Accounts

Players can make an account to keep their bingo books on any device. This needs a Postgres database (the Neon project is called Konoha-Clash).

1. In Neon, open the Konoha-Clash project, choose Connect, and copy the connection string.
2. In Render, open the service, choose Environment, and add it as `DATABASE_URL`.

Tables are created automatically. Without `DATABASE_URL`, sign-in is hidden and bingo books stay in the browser.
