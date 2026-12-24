# The Ask box

One text field, six things: check a job text against the work, look inside the public code, make a CV and an email, draw a sticker, change the site, save a page for a visitor. The model calls go straight to the Claude API.

## Turn it on

| Variable | Needed | What for |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | yes | without it the box answers `not_connected` |
| `DATA_DIR` | no | folder that counts money and questions and keeps stickers and pages. `.data` when left out |
| `CLIENT_IP_HEADER` | behind a proxy | header with the visitor's address. Without it everybody behind the same proxy shares one limit |
| `KV_REST_API_URL` and `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` | only on Vercel | storage in place of the folder, because files do not last there |
| `STICKER_SECRET` | no | seals drawings, 16 characters or more. Left out, one is made and kept in the storage |
| `STICKER_ADMIN_KEY` | no | takes down any sticker, 16 characters or more |

The folder ignores itself in git. The index of the code has to travel with the server, which `outputFileTracingIncludes` in `next.config.ts` takes care of.

## Limits and prices

All in `config.ts`: dollars per day and month, questions per visitor, tokens and seconds per answer, stickers per visitor, prices. Before the first model call the most an answer can cost is set aside; afterwards the real cost from the token counts replaces it. A server that dies halfway leaves the sum too high, never too low. Also set a monthly limit in the Claude Console, as a second lock that does not depend on this code.

## Colours in the code

`colour.ts` runs Shiki on the server and sends per line what each piece is (`marks`). The colours are in `app/(site)/site.css` under `.code [data-kind]`. A new kind of file needs a line in `LANGUAGE` in `work.ts` and, for a new language, one in `LANGUAGES` in `colour.ts`; a test fails when the index holds a file without colours.

## Refresh the index of the code

```
pnpm index
```

It uses the signed-in `gh`, reads only public repositories of SilkePilon that are no forks, and downloads only what changed. `--all` downloads everything again. The result is `data/work.idx`; links in answers point at the commit it was made from. Which repositories stay out, and what is filtered from the rest, is at the top of `tools/refresh.ts`.

## Facts

`facts.ts` holds every fact the box may state about Silke. The CV is put together from it word for word. A skill or a project that is not there will not be claimed, also when the code shows it.

## What is stored

- Two codes per visitor, one from address and browser, one from the address alone, both with a salt of that day. The salt is thrown away, the address is never stored. The second one has higher limits (`house` in `config.ts`), because a browser can call itself anything.
- The last four questions of a conversation, with the job text, for two hours.
- Saved pages for 30 days. Silke can take one down sooner: `curl -X DELETE https://<site>/api/pages -H 'content-type: application/json' -d '{"id":"<last part of the address>","key":"<STICKER_ADMIN_KEY>"}'`. Stickers until they are taken down or the wall is full (80).
- The log line of an answer has the kind, seconds, dollars and token counts. Never text.

## Text of strangers

Job texts, questions, repository files and earlier answers go into the user message between lines with a random code. The rules say that they are material. That alone is not trusted: `clean.ts` drops sentences with foreign links, invented years, salaries and promises, proof has to be a line that was really opened, the email always goes to Silke, and only a short message can change the site.

## Bots

`human()` in `guard.ts` is called before anything else and refuses requests from other sites. A check for bots belongs there too.

## Tests

`pnpm test`, without a key and without network.
