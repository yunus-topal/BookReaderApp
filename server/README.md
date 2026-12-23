# Translation server

A Cloudflare Worker that passes text from the app to DeepL. Your DeepL key stays here, and each
person signs in with an access code you make up for them.

## Set it up

You need Node.js. Run these in this folder:

```sh
npm install
npx wrangler login
npx wrangler secret put DEEPL_API_KEY
npx wrangler secret put ACCESS_CODES
npm run deploy
```

If Wrangler asks whether to create a Worker called `book-reader-translate`, answer yes.

`ACCESS_CODES` is a list of `name:code` pairs, such as `yunus:CODE1, friend:CODE2`. Make each code
long and random, for example with `node -p "crypto.randomBytes(12).toString('hex')"`. Names and
codes can't contain commas.

## Change who has access

Run `npx wrangler secret put ACCESS_CODES` again with the new list. Anyone left out loses access.

## Change the limit

Each code can translate 100,000 characters a month. Change `MONTHLY_CHARACTERS_PER_CODE` in
`wrangler.jsonc` and run `npm run deploy`.
