# silkepilon.dev

The personal site of Silke Pilon: who I am, where I work and what I build. The front page is a street pole drawn with three.js. Its signs, lights and cabinet lead to the work page, the blog, the status of my sites, the music I am playing, a wall of stickers and a box where visitors can ask an AI about my work.

Built with Next.js 16, React 19, three.js, the Vercel AI SDK and the Claude API.

## Run it

Needs Node 24 and pnpm.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

The site opens on http://127.0.0.1:4400. Every key in `.env.local` is optional. Without `ANTHROPIC_API_KEY` the Ask box says it is not connected, and without the Spotify keys the music sign shows no song.

| Variable | What for |
| --- | --- |
| `ANTHROPIC_API_KEY` | the Ask box and new stickers |
| `STICKER_SECRET` | seals drawings, 16 characters or more |
| `STICKER_ADMIN_KEY` | takes down stickers and saved pages, 16 characters or more |
| `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN` | the song on the music sign |
| `SITE_URL` | address in share links, `https://silkepilon.dev` when left out |
| `DATA_DIR` | folder for stickers, saved pages and the AI budget, `.data` when left out |
| `CLIENT_IP_HEADER` | header with the visitor's address when a proxy sets one, such as `cf-connecting-ip` |

To connect Spotify, add the client ID and secret, open http://127.0.0.1:4400/api/music/connect and sign in. The refresh token stops working after 180 days, then do this again.

The top light shows whether everything on <https://status.silkepilon.dev> is up. It reads the public pages of [Kener](https://kener.ing), so it needs no key. The address is `links.status` in `lib/facts.ts`.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm test` | tests, without keys or network |
| `pnpm typecheck` | types |
| `pnpm build` | production build |
| `pnpm index` | reads my public repositories again for the Ask box |
| `pnpm activity` | renews the GitHub numbers |

Spending limits, models and the way the Ask box works are described in [lib/ai/README.md](lib/ai/README.md).

## Write a post

Every post is a Markdown file in `content/blog`. The file name becomes the address, so `my-homelab.md` is `/blog/my-homelab`.

```markdown
---
title: My homelab
summary: One sentence for the list and the RSS feed.
date: 2027-01-15
---

The text starts here.
```

Two lines are optional. `board: Homelab` puts a shorter title on the board of the street pole, which has room for three lines of ten letters. `draft: true` shows the post with `pnpm dev` but leaves it out of the build.

Put pictures in `public/blog` and link them as `/blog/name.webp`. A new post goes live with the next release, on `/blog` and in `/rss.xml`.

## Pictures on the work page

They are React components in `studio/`. With `pnpm dev` running, `node tools/render-work.mjs <project>` renders them to `public/work`, and `node tools/collect.mjs` updates the list in `lib/shots.json`. This needs ffmpeg and Chromium from Playwright.

## Deploy

Publishing a GitHub release builds `ghcr.io/silkepilon/portfolio:<version>`. The site runs on my [homelab](https://github.com/SilkePilon/homelab) from `apps/sites/portfolio`, where Argo CD picks up the new version.

```bash
docker run -p 3000:3000 --env-file .env.local -v portfolio-data:/data ghcr.io/silkepilon/portfolio:3.3.0
```
