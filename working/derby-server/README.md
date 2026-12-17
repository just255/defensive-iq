# The friends server

It keeps each player's best derby round, so friends see each other on the leaderboard, and his saved data, so it follows him to another
phone. A Cloudflare Worker with a D1 database, on the free plan. Nobody signs up.

## What it keeps

A player: his friend code, his nickname (two words from `../view-mock-astra/leaderboard/nicknames.js`), his best round of each game, his
saved data, the day he was made, the last day he was seen, the order his keys were last used in, and a hash of each key and of his private
link's. Beside the players, how many were made today. No address, device, email or real name. `schema.sql` is the whole list.

- The **friend code** (`HAWK-K7M2`) is public and only reads.
- The **key** is private: it is the player. The server says it once and stores only its hash, so a lost key cannot be looked up.
- The **private link** is the page's address with a link key after a `#`, the part a browser never sends to a server. `POST /link` makes
  the link key. All it can do is be traded, by `POST /key`, for a new phone's own key to the same player. It works again and again, so it
  is also his backup if a phone is lost: whoever has it can get in. Making a new link ends the old one, but the phones that came in by
  it stay. The page should take the link key out of the address bar once it is read.
- At most 10 phones have a key. The 11th ends the key that was unused longest.
- The **name he gives a friend** stays out of every call but `PUT /saved`, and there the page must encrypt it first. The server cannot
  read saved data, so it cannot check that either.
- A player nobody has seen for 365 days is erased, saved data too; one who was only ever seen on one day, after 30. Using a key or the
  link is being seen; being looked up by a friend is not.
- **Erased is not gone at once.** Cloudflare keeps its own backups of the database (D1 Time Travel), and for 7 days the owner of the
  account can restore what was erased. The page should not promise more.

## The calls

JSON in and out. "Key" means the header `Authorization: Bearer <key>`. A refusal has a status code and `{"error": "one plain sentence"}`.

| Call | Key | Send | Answer |
|---|---|---|---|
| `POST /player` | | `{"nickname":["iron","hawk"]}` | `{"code":"HAWK-K7M2","name":"Iron Hawk","google":false,"key":"…"}` |
| `GET /player` | yes | | `{"code":"HAWK-K7M2","name":"Iron Hawk","google":false}` |
| `PUT /player/nickname` | yes | `{"nickname":["cosmic","otter"]}` | `{"code":"HAWK-K7M2","name":"Cosmic Otter","google":false}` |
| `DELETE /player` | yes | | `{"erased":"HAWK-K7M2"}` |
| `POST /round` | yes | `{"game":"derby","feet":1240,"homers":3,"longest":450,"best":2,"by":"Dante Rivers","date":"2026-12-20"}` | `{"kept":true,"round":{…}}`: the round he has now |
| `POST /rows` | | `{"codes":["HAWK-K7M2"]}`, up to 50, 10 calls a minute | `{"players":[{"code":"HAWK-K7M2","name":"Iron Hawk","rounds":[{"game":"derby","feet":1240,…}]}]}` |
| `GET /saved` | yes | | `{"version":3,"data":"…"}`; version 0 and null before the first |
| `PUT /saved` | yes | `{"basedOn":3,"data":"…"}`, up to 16 KB | `{"version":4}`; 409 with the newer `version` and `data` when it changed since |
| `POST /link` | yes | `{}` | `{"link":"…"}`; the link before it stops working |
| `POST /key` | | `{"link":"…"}` | `{"code":"HAWK-K7M2","name":"Iron Hawk","google":false,"key":"…"}`, a key of this phone's own |
| `DELETE /key` | yes | | `{"signedOut":"HAWK-K7M2"}`; 409 when that key is the only way in: no other key, no link |

`POST /player` answers 503 when 500 players were made that day ("Try again tomorrow."), and 507 when the database is past 400 MB. Every
call answers 429 when there are too many in a minute.

The page should send every finished round, not only the better ones: the server keeps the best by the board's own rule, and playing is
being seen.

Google sign-in (`POST /google/nonce`, `POST /google`, `DELETE /google`) is written and tested but switched off: it answers 503 until its
two secrets are set, which is the next stage. `sign-in.mjs` says how it works.

## What the free plan gives, and what uses it up

- **100,000 requests a day.** Every one counts, refused ones too, so this server's own limits cannot protect that number: one script can
  use up the day. After that Cloudflare answers for the server, with its own error page (1027), which is not this server's JSON.
- **100,000 rows written a day.** Making a player writes about 7, a kept round or saved data 1, and being seen the first time in a day 1.
  When two phones of one player take turns, each call with a key writes 1 more, even one that only reads: the server notes which key was
  used last. Today's 500 new players take about 3,500.
- **5 million rows read a day.** `POST /rows` with 50 codes reads about 100, a player and a round for each. At 10 calls a minute, all day,
  one address reads 10 x 60 x 24 x 100 = 1.44 million, under a third. It takes four such addresses to use up the day.
- When the reads or the writes are used up the database refuses every call, and the server answers 500.

All three start again at midnight UTC. **So the page must work with the server down:** it keeps everything on the phone first, sends it
when it can, and treats no answer, a page that is not JSON and any 5xx alike, without stopping the game.

The day's 500 new players are for everyone together, so one address at 5 a minute can use them up in 100 minutes. Then nobody new gets
in until midnight UTC; those who exist notice nothing.

The numbers that keep throwaway players from filling the database are in `settings.mjs`, with the sum.

## Where each job lives

| File | Job |
|---|---|
| `worker.mjs` | The calls: who may make one, which player it is for, the answer, the daily run |
| `rules.mjs` | What a call may hold |
| `store.mjs`, `schema.sql` | The rows |
| `player.mjs` | What an answer shows of a player |
| `secrets.mjs` | Codes, keys and their hashes |
| `phone-key.mjs` | One more phone's key to a player |
| `address.mjs` | Which callers share an allowance |
| `sign-in.mjs`, `google.mjs` | Google sign-in, and whether a Google token is real |
| `settings.mjs`, `wrangler.toml` | The numbers: the second has those Cloudflare reads (the daily run, the rate limits) and the 365 days |
| `server-check.mjs` | The tests, with `d1-on-node.mjs` (the database) and `homer-range.mjs` (the shortest and longest homer) |

`node server-check.mjs` needs no install and no network.

The hitters, the outs, the rank rule and the nicknames come from the game's own files. Publish the server again when one of them changes:
until then it refuses a new hitter or a new word.

## Switching it on

Once, by the owner. It needs Node and a free Cloudflare account.

1. Sign up at https://dash.cloudflare.com/sign-up and confirm the email. Stay on the free plan.
2. In a terminal, in this folder, sign in (a browser page opens, press Allow):

       npx wrangler@latest login

3. Make the database:

       npx wrangler@latest d1 create derby-friends

   It prints a `database_id`. Put it in `wrangler.toml` in place of `PUT-THE-DATABASE-ID-HERE`. If it offers to add it for you, say no.
4. Make the tables, once:

       npx wrangler@latest d1 execute derby-friends --remote --file=schema.sql

5. Publish. The first time it asks for a name for your `workers.dev` address, which everyone can see, so leave your own name out of it:

       npx wrangler@latest deploy

   It prints the server's address, like `https://derby-friends.<name>.workers.dev`. The page needs that address.
6. Try it, in PowerShell, with your own address in the first line. This makes one player and erases him. His key stays in `$player`, which
   the last line drops, so it is never on the screen or in a file:

       $server = "https://derby-friends.<name>.workers.dev"
       $player = Invoke-RestMethod -Method Post -Uri "$server/player" -Body '{"nickname":["iron","hawk"]}'
       "made $($player.code), $($player.name)"
       $gone = Invoke-RestMethod -Method Delete -Uri "$server/player" -Headers @{ Authorization = "Bearer $($player.key)" }
       "erased $($gone.erased)"
       Remove-Variable player, gone

   Right is two lines with the same code (yours is another one), and nothing in red:

       made HAWK-K7M2, Iron Hawk
       erased HAWK-K7M2

   That also proves that Cloudflare says how big the database is, which the server asks before it makes a player. If the first
   red text says `(500)` or "The friends server had a problem", run `npx wrangler@latest tail` in another window and try again: "the
   database did not say how big it is" there means that Cloudflare does not say it, and no one can become a player until the server is
   changed.

After a change: `node server-check.mjs`, then step 5 again. To see the server's errors live: `npx wrangler@latest tail`.
To switch it off: `npx wrangler@latest delete`.
