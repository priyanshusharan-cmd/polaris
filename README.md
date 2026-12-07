# Polaris

**India's polar science, brought to the surface.**

Live site: https://priyanshusharan-cmd.github.io/polaris/

Polaris is an outreach portal and knowledge repository for the National Centre for Polar and Ocean Research (NCPOR, Ministry of Earth Sciences). It archives expedition reports, scientific datasets, publications, photographs and films, and turns approved work into posts for the website and social media.

Built for Smart India Hackathon problem statement **SIH26063: Integrated Polar Science Outreach, Knowledge Repository and Media Dissemination Portal**, as the OOM (Object Oriented Modelling, 23CS5PCOOM) mini project at B.M.S. College of Engineering, Dept. of CSE.

## Features

| Screen | Route | Who |
|---|---|---|
| Cinematic home with a scroll-driven 3D iceberg | `/` | Everyone |
| Expedition timeline and station map | `/expeditions` | Everyone |
| Knowledge archive: search, filters, detail, dataset access requests | `/archive`, `/archive/item?id=` | Everyone |
| Media gallery with lightbox | `/gallery` | Everyone |
| Upload wizard for reports, datasets, papers and media | `/upload` | Researcher |
| Review board driven by the resource state machine | `/admin` | Admin |
| Outreach studio: generate, preview and schedule posts | `/studio` | Admin |
| Analytics dashboard | `/analytics` | Everyone |

Use the **Visitor / Researcher / Admin** switch in the navigation to move between roles. The full demo flow is: upload as a Researcher → review and publish as an Admin → the item appears in the archive → generate a post for it in the studio.

## UML ↔ code

- **Class diagram:** `src/lib/types.ts` (User roles, Expedition, Resource with Report / Dataset / Publication / MediaAsset, OutreachPost, ApprovalEvent)
- **State diagram:** `src/lib/workflow.ts` (Draft → Submitted → Under review → Approved → Published → Archived, with the Changes-requested loop)
- **Use cases / sequence / activity:** the upload → review → publish → share flow across `/upload`, `/admin`, `/archive` and `/studio`

## Tech

Next.js 15 (App Router, static export) · TypeScript · Tailwind CSS v4 · React Three Fiber + Three.js · Motion · Lenis · Recharts · lucide-react

All data is mock data in `src/data`; app state persists in the browser's localStorage.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. `npm run build` writes a static site to `out/`, which can be deployed to Vercel, Netlify or GitHub Pages.

## Team

Pratyush Ojha · Preet S Malpani · Prerit Jain · Priyanshu Sharan

## Credits

Photographs are stand-ins from Wikimedia Commons contributors and NASA, used under CC0, CC BY, CC BY-SA and public domain terms. See `/about#credits` in the app. They are not NCPOR's own photographs.
