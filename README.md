<a href="https://priyanshusharan-cmd.github.io/polaris/"><img src="docs/hero.svg" alt="Polaris, from the aurora to the sea floor. An instrument on an orange line goes down through air, ice, sea and sea bed." width="100%"></a>

<p align="center">
  <a href="https://priyanshusharan-cmd.github.io/polaris/"><b>Open the site</b></a> ·
  <a href="docs/USER_MANUAL.md">User manual</a> ·
  <a href="docs/API.md">API</a> ·
  <a href="SECURITY.md">Security</a> ·
  <a href="DESIGN.md">Design</a>
</p>

<p align="center">
  <a href="https://github.com/priyanshusharan-cmd/polaris/actions/workflows/checks.yml"><img src="https://github.com/priyanshusharan-cmd/polaris/actions/workflows/checks.yml/badge.svg" alt="Checks"></a>
  <a href="https://github.com/priyanshusharan-cmd/polaris/releases"><img src="https://img.shields.io/github/v/release/priyanshusharan-cmd/polaris?color=ff5a1f&label=release" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/priyanshusharan-cmd/polaris?color=0d2f85" alt="MIT licence"></a>
</p>

https://github.com/user-attachments/assets/67dcc23e-2426-464d-9271-51ccefda596e

<p align="center">
  <a href="https://github.com/priyanshusharan-cmd/polaris/releases/download/v1.0.0/polaris-film-4k-60fps.mp4"><b>Download the film in 4K</b></a><br>
  <sub>3840 × 2160, 60 frames a second, 4 min 7 s, 715 MB</sub>
</p>

Polaris is an open archive for India's polar science. Every report, dataset, paper, photograph and film hangs at the height it was collected, from satellites 824 km up to mud 4,180 m down. Scroll, and an instrument on a line goes down past them.

<img src="docs/descent.webp" alt="Scrolling the home page: a weather balloon becomes an ice drill, then a water sampler, then a sediment corer" width="100%">

Each layer has its own instrument. The balloon goes behind the snowline as the drill comes out under it, and the water sampler writes its own temperature and salinity curves on the way down. It is one live WebGL scene, and it holds 60 frames a second on a laptop.

## What the problem statement asks for

[Smart India Hackathon 2026, SIH26063](https://www.sih.gov.in/sih2026PS), set by the National Centre for Polar and Ocean Research:

> Develop a comprehensive outreach portal that archives expedition reports, scientific datasets, publications, photographs, videos and institutional activities while generating content for websites and social media.

| Asked for | Where it is |
|---|---|
| Expedition reports | [Archive](https://priyanshusharan-cmd.github.io/polaris/archive/?type=report), and season by season in [Expeditions](https://priyanshusharan-cmd.github.io/polaris/expeditions/) |
| Scientific datasets | [Archive](https://priyanshusharan-cmd.github.io/polaris/archive/?type=dataset), open or on request |
| Publications | [Archive](https://priyanshusharan-cmd.github.io/polaris/archive/?type=publication) |
| Photographs and videos | [Gallery](https://priyanshusharan-cmd.github.io/polaris/gallery/), with films that play on their page |
| Institutional activities | [Activities](https://priyanshusharan-cmd.github.io/polaris/activities/): open days, lectures, exhibitions, school calls, workshops |
| Content for websites | [Outreach](https://priyanshusharan-cmd.github.io/polaris/studio/) writes an article and its HTML. [RSS](https://priyanshusharan-cmd.github.io/polaris/feed.xml) and [JSON](https://priyanshusharan-cmd.github.io/polaris/feed.json) feeds carry new records by themselves |
| Content for social media | [Outreach](https://priyanshusharan-cmd.github.io/polaris/studio/) writes the post in three voices and draws a picture at the right size for Instagram, X, LinkedIn and YouTube |

<table>
<tr>
<td width="50%"><img src="docs/stations.jpg" alt="India's stations drawn on the snowline at dawn, with Dakshin Gangotri buried underneath"></td>
<td width="50%"><img src="docs/archive.jpg" alt="The archive, with a small section on the left that lowers its line to the record being pointed at"></td>
</tr>
<tr>
<td><img src="docs/sea.jpg" alt="The water sampler dropping through the underside of the ice"></td>
<td><img src="docs/outreach.jpg" alt="The outreach page, with the generated post and picture side by side"></td>
</tr>
</table>

<img src="docs/phone.jpg" alt="Four phone screens: the opening, a station, the archive and the sea bed" width="100%">

## The life of a record

<img src="docs/lifecycle.svg" alt="Draft, submitted, under review, approved, published. A reviewer can send a record back for changes." width="100%">

A record's state is drawn as a length of line, so it reads without colour. Nobody can publish their own work: a second person always reviews it.

## Try it

**In the browser.** The [public site](https://priyanshusharan-cmd.github.io/polaris/) is a demo that needs no account. Open the workspace, choose Researcher or Admin, and take a record from upload to post. Everything stays in your browser.

**The full version**, with accounts, files and a database, in one container:

```bash
docker run -p 127.0.0.1:8787:8787 -e POLARIS_DEMO=1 -v polaris:/data ghcr.io/priyanshusharan-cmd/polaris
```

Open http://localhost:8787. The first run prints two demo accounts and their passwords.

**From source**, with Node 22.18 or newer:

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | The demo version at http://localhost:3000 |
| `npm run dev:api` and `npm run dev:app` | The full version while developing, in two terminals |
| `npm run build:app` then `npm start` | The full version, built, at http://localhost:8787 |
| `npm test` | 23 server tests, 18 of them attacks |
| `npm run loadtest` | Up to 500 connections at once against a real server |

## How it runs

<img src="docs/architecture.svg" alt="The browser talks to one container that serves the site and the API, backed by SQLite and files on disk. GitHub Pages serves the demo." width="100%">

The site and its API share one origin, so there are no cross-site cookies and no CORS to get wrong. GitHub Pages only serves files, so it hosts the demo. The container runs anywhere that runs Docker:

| Setting | Meaning |
|---|---|
| `PUBLIC_ORIGIN` | The address people use, such as `https://polaris.example.org`. Changes from any other origin are refused |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Creates the first admin on an empty database. Everyone else joins by invitation |
| `TRUSTED_PROXIES` | How many proxies stand in front, so rate limits see real addresses |
| `MAX_UPLOAD_MB` | Largest file, 50 by default |
| `DATA_DIR` | Database and files, `/data` in the container |

**Built with** Next.js 15, React 19, TypeScript, Tailwind CSS 4, Three.js and hand-written GLSL, Motion, Lenis, Hono, Zod and Node's own SQLite.

## Where the model lives

| Diagram | Code |
|---|---|
| Class diagram | [`src/lib/types.ts`](src/lib/types.ts) |
| State diagram | [`src/lib/workflow.ts`](src/lib/workflow.ts), enforced again by the server in [`server/app.ts`](server/app.ts) |
| Use cases | [`server/test/api.test.ts`](server/test/api.test.ts) |

## Credits

Made by [Priyanshu Sharan](https://github.com/priyanshusharan-cmd).

The records are samples written to show how the archive works. They are not NCPOR's own. Photographs come from Wikimedia Commons contributors and NASA under CC0, CC BY, CC BY-SA and public domain terms, listed in [`credits.json`](public/img/credits.json). Coastlines are from Natural Earth. The typeface is Anek by Ek Type.

[MIT licence](LICENSE) · [Privacy](docs/PRIVACY_POLICY.md) · [Terms](docs/TERMS_AND_CONDITIONS.md)
