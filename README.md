# Party Pack 🎉

Ten party games for 2, 3 or 4 teams, run by one moderator on a laptop connected to the TV.

## Start it

Double-click **start.bat** (or run `node server.js` in this folder), then open **http://localhost:8787** on the laptop.
First screen: pick 2 / 3 / 4 teams and name them. Everything after that is clicks or keys.

* The 8 on-screen games also work by opening `public/index.html` directly (no server).
* **Family Feud** and **Who's Most Likely To** let everyone answer from their phone (see below).

### Phones for Feud + Most Likely To (three ways)
1. **Laptop server** (`start.bat`): phones on the same Wi-Fi / hotspot scan the QR code. Nothing goes online.
2. **Hosted page** (GitHub Pages): phones connect straight to the moderator's browser through PeerJS (a free public matchmaking service is used only to introduce the two browsers; answers never go through a server of ours). Keep the moderator tab open. Works on any network.
3. **Enter by hand**: a button on the QR screen lets you type the answers people shout out, or tally votes with + / −. Always works, even offline.

If Windows asks about the firewall the first time you use the laptop server, allow Node on *Private* networks, otherwise phones can't connect.

## The games

| # | Game | How it scores |
|---|------|---------------|
| 1 | Word Ladder: change one letter at a time (fish → fist → fast → past). 69 verified ladders, 3–6 steps; type each word the team says, the app checks the rules | 10, +5 for the shortest route |
| 2 | Mythology Quiz: 4 options, ~5 questions per team, mostly Mahabharata and Ramayana | right +10; wrong → other teams can steal +5 |
| 3 | Guess the Hook Step: performer sees title + step, team faces away | guessed +10, steal +5 |
| 4 | Badly Explained Plot: 58 plots (Hindi easy→hard, Tamil/Malayalam/Kannada easy–medium) | guessed +10 (+5 if a hint was used), steal +5 |
| 5 | Blind Karaoke: pick a language, the song appears, you play the track from your phone, no lyrics on screen. 98 songs | rate Nailed +10 / Decent +5 |
| 6 | 5-Second Rule: 3 things in a category in 5 seconds. 85 categories | +5 (tap the "5 pts" button to switch to 10 / 3) |
| 7 | Family Feud *(live link)*: everyone answers on their phone, answers are grouped (spelling, plurals, "tv remote" = "remote"), top 8 become the board | each revealed answer is worth the number of people who said it |
| 8 | Who's Most Likely To *(live link)*: everyone votes, each team predicts the winner first | right prediction +10 |
| 9 | Taboo: 78 cards, 60 s per team | ✓ +1, taboo −1 |
| 10 | Fake Expert: 45 silly topics, 15 s prep then 60 s | Funny +5 / Convincing +10 / Genius +15 |
| 11 | Guess the Celeb: 127 celebs, yes/no questions (max 20), a helper who sees the screen answers | +15 within 5 questions, +10 within 10, +5 within 20; steals +5 |

Teams take turns automatically. In the header: **±1 / 5 / 10** sets the step for the − / + buttons on every team.
Keys: `1`-`4` = that team (steal), `Enter` = right, `N` = next, `Space` = start/pause, `H` = hint, `R` = reveal/reroll.

## Cutting things down
Songs, categories, topics, taboo cards, questions: every game with a **⚙ 82/82** button lets you untick items (stored in the browser).
To change the content itself, edit the files in `public/data/` (plain JavaScript arrays).

## Please skim these before the party
* `data/dance.js`: the hook-step descriptions are **my own wording** of each song's step from memory. Cut any that are not right (the "Kannada" and "Malayalam" ones especially).
* `data/songs.js`: titles and movie names were written from memory. Tamil/Hindi ones are very safe; skim Kannada and Malayalam.
* `data/mythology.js`: answers are from memory of the epics; if a question feels disputed, untick it with ⚙.
* `data/plots.js`: only family-friendly; extra hint line is shown only if you press Hint.

## Files
`server.js` (tiny laptop server, no packages) · `public/data/roster.local.js` (your family's names, git-ignored; the published copy uses placeholders, use *Edit names* in the game) · `public/` (the game) · `public/join.html` (the phone page)
