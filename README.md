# Lectures London

[![Deploy](https://github.com/Pingid/lectures.london/actions/workflows/deploy.yml/badge.svg)](https://github.com/Pingid/lectures.london/actions/workflows/deploy.yml)

[lectures.london](https://lectures.london) is a directory of free public talks and lectures hosted by universities and institutions across London — covering law, art, philosophy, history, economics, science and more.

Listings are scraped daily from each host, compiled into a static site, and published with RSS feeds, calendar (`.ics`) exports, and automated posts to Twitter and Bluesky.

## How it works

A scheduled GitHub Action runs daily to:

1. **Scrape** each source into a single `lectures.json` + `hosts.json`.
2. **Build** the static client from that data.
3. **Deploy** to Cloudflare Workers and **post** new lectures to social media.
4. **Archive** every lecture to object storage, so that its page keeps working once it is no longer listed.

The site is built only from the latest scrape. Any other url gets the 404 page, which asks the Worker
(`/api/lectures/:host/:lecture`) for the lecture in the archive before giving up.

## Project structure

This is a pnpm workspace monorepo.

- `@client` — the [Astro](https://astro.build) + [SolidJS](https://www.solidjs.com) website (search, RSS, calendar exports).
- `@worker` — the Cloudflare Worker that serves the built client.
- `@package/shears` — small HTML scraping/query toolkit.
- `@package/scrapers` — one scraper per host, built on `shears`, normalising lectures into a shared schema.
- `@package/storage` — the lecture archive (`Store`), and the storage backends it can use: `r2` (Worker binding), `s3` (any S3 compatible service) and `memory`.
- `@package/scripts` — CLI tools (`collect`, `archive`, `tweet`, `bluesky`) that drive the data pipeline.

## Getting started

Requires [Node.js](https://nodejs.org) 24.24+ and [pnpm](https://pnpm.io) 12+.

```bash
pnpm install        # install dependencies
pnpm build:ts       # build the workspace packages
pnpm collect        # scrape lectures -> @client/lectures.json + hosts.json
```

Then run the site locally:

```bash
cd @client
pnpm dev            # start the dev server
```

## Common commands

Run from the repo root:

| Command                       | Description                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------- |
| `pnpm build`                  | Build packages and the client for production.                                   |
| `pnpm collect`                | Scrape all sources and write `lectures.json` / `hosts.json`.                    |
| `pnpm archive`                | Save `lectures.json` to the archive (needs the `ARCHIVE_S3_*` variables below). |
| `pnpm watch:ts`               | Rebuild packages on change during development.                                  |
| `pnpm tweet` / `pnpm bluesky` | Post upcoming lectures to social media (needs API credentials).                 |
| `pnpm deploy:worker`          | Scrape, build and deploy to Cloudflare from your machine.                       |
| `pnpm format`                 | Format the codebase with Prettier.                                              |

## Adding a new source

1. Create `@package/scrapers/src/sources/<name>/index.ts` with a scraper that returns lectures in the shared schema.
2. Export it from `@package/scrapers/src/sources/index.ts`.
3. Run `pnpm build:ts && pnpm collect` to verify the output.

## Archive storage

`pnpm archive` writes over the S3 api, configured by `ARCHIVE_S3_ENDPOINT`, `ARCHIVE_S3_BUCKET`, `ARCHIVE_S3_ACCESS_KEY_ID`,
`ARCHIVE_S3_SECRET_ACCESS_KEY` and optionally `ARCHIVE_S3_REGION`. The Worker reads the same bucket through its `ARCHIVE`
binding. To store lectures elsewhere, implement `IStorage` and pass it to `Store`.

To try it locally, build the client, run `pnpm -C ./@worker exec cf dev` and then:

```bash
ARCHIVE_S3_ENDPOINT=http://localhost:8787/cdn-cgi/local/r2/s3 ARCHIVE_S3_BUCKET=lectures-london-archive ARCHIVE_S3_ACCESS_KEY_ID=local ARCHIVE_S3_SECRET_ACCESS_KEY=local-secret pnpm archive
```

## License

MIT
