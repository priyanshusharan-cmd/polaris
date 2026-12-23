<div align="center">

<img src="hero.svg" alt="Polaris, from the aurora to the sea floor" width="100%"/>

# Polaris user manual

For visitors, researchers, reviewers and the people who run the server.

[Open Polaris](https://priyanshusharan-cmd.github.io/polaris/) · [Back to the README](../README.md) · [API](API.md) · [Security](../SECURITY.md) · [Privacy](PRIVACY_POLICY.md) · [Terms](TERMS_AND_CONDITIONS.md)

</div>

## Contents

**For everyone**
1. [What Polaris is](#1-what-polaris-is)
2. [Two versions](#2-two-versions)
3. [The descent](#3-the-descent)
4. [The archive](#4-the-archive)
5. [A record's page](#5-a-records-page)
6. [Asking for a restricted file](#6-asking-for-a-restricted-file)
7. [Expeditions, gallery and activities](#7-expeditions-gallery-and-activities)
8. [Feeds](#8-feeds)

**For researchers**

9. [Getting in](#9-getting-in)
10. [Adding a record](#10-adding-a-record)
11. [After you submit](#11-after-you-submit)

**For admins**

12. [Reviewing](#12-reviewing)
13. [Access requests](#13-access-requests)
14. [People](#14-people)
15. [History and progress](#15-history-and-progress)
16. [Outreach: posts and articles](#16-outreach-posts-and-articles)

**For whoever runs it**

17. [Start the full version](#17-start-the-full-version)
18. [Go live](#18-go-live)
19. [Settings](#19-settings)
20. [Backups and updates](#20-backups-and-updates)
21. [Working on the code](#21-working-on-the-code)

**Help**

22. [Troubleshooting](#22-troubleshooting)
23. [Accessibility](#23-accessibility)
24. [Glossary](#24-glossary)
25. [Questions and answers](#25-questions-and-answers)

---

## 1. What Polaris is

Polaris keeps polar science in one place and arranges it by the height at which it was collected. A
satellite image sits high in the air. A firn core hangs in the ice. Mud from the sea floor lies at the bottom.

| Layer | What is there |
|---|---|
| **Air** वायु | Satellites, balloons, aerosols, the aurora |
| **Surface** धरातल | Stations, weather, snow, wildlife |
| **Ice** हिम | Ice and firn cores, glaciers |
| **Sea** सागर | Temperature, salinity, sea life |
| **Bed** तल | Sediment, rock |

It was made for Smart India Hackathon 2026, problem SIH26063. **The records are samples** that show how the
archive works. Don't cite them as real measurements.

## 2. Two versions

| | Public demo | Full version |
|---|---|---|
| Where | [priyanshusharan-cmd.github.io/polaris](https://priyanshusharan-cmd.github.io/polaris/) | Your own server |
| Accounts | None. You step into a role. | By invitation, with passwords |
| Your changes | Stay in your browser | Saved in a database, shared by everyone |
| Files | Never leave your computer | Uploaded and stored |
| Good for | Looking around, learning, presenting | Real use |

In the demo, **Start the demo over** removes everything you added.

## 3. The descent

Scroll down the home page. An orange line marks where you are, and the tag on it reads your height. The
instrument changes with the layer: a weather balloon, an ice drill, a water sampler, a sediment corer.

Records hang beside the line at their real heights. Click one to open it. If you scroll quickly, the
instrument catches up.

Orange always means the same thing: where you are, what you can press, or what is moving.

## 4. The archive

Everything published, in one list.

| Tool | Use it to |
|---|---|
| **Search the archive** | Look through titles, summaries, authors and tags |
| Type | Reports, datasets, papers, photographs and films, activities |
| **Filter by layer** | Show one layer |
| Access | Open, or on request |
| Sort | Newest, oldest, height or most read |

Your filters are in the address, so a copied link opens the same list. For example,
[`/archive/?type=dataset`](https://priyanshusharan-cmd.github.io/polaris/archive/?type=dataset) shows only datasets.

"Nothing at this height" means no record matches. **Show every record** clears the filters.

## 5. A record's page

| Part | Shows |
|---|---|
| Title and summary | What it is |
| The line | How high or deep it was collected |
| Details | Authors, date, expedition, format, and fields for its type |
| File | A download, or **Request access** |
| **Near this one** | Records from similar heights |
| **Copy link** | The address of this record |

Films play on the page.

## 6. Asking for a restricted file

1. Open the record and press **Request access**.
2. Give your name, email, institution and how you will use the file.
3. Send it. The page now says that your request is waiting.
4. When an admin decides, the same page shows the download, or says it was turned down.

**Come back in the same browser.** Polaris remembers your request there with a private reference that is
shown once. It sends no email. If you clear your browser's data, ask again.

## 7. Expeditions, gallery and activities

- **Expeditions** go season by season, with polar maps and the records from each.
- **Gallery** has the photographs and films, each with its credit and license.
- **Activities** lists open days, lectures, exhibitions, school calls and workshops.

Photographs belong to their photographers. Check the credit before you reuse one. The full list is in
[`credits.json`](../public/img/credits.json).

## 8. Feeds

| Feed | Address |
|---|---|
| RSS | [`/feed.xml`](https://priyanshusharan-cmd.github.io/polaris/feed.xml) |
| JSON | [`/feed.json`](https://priyanshusharan-cmd.github.io/polaris/feed.json) |

Both list the 50 newest published records. Add the RSS address to a feed reader, or to a website that
shows headlines.

---

## 9. Getting in

**Demo.** Open the workspace and choose **Researcher** or **Admin** under *Try it as*.

**Full version.** Accounts are by invitation. An admin creates one and passes you the link. Open it, enter
your name and choose a password.

## 10. Adding a record

Open **Upload**. The form asks five things.

**1. What is it?** The type decides which details come later.

| Type | Extra details |
|---|---|
| Report | Pages |
| Dataset | Format, what was measured |
| Paper | Journal, volume |
| Photograph or film | Credit, length in seconds for films |
| Activity | Kind, where, when, last day, how many people came |

**2. At what height?** Drag the line, or type metres above or below. Use minus for below. Heights count from
the local ground, ice or sea surface.

**3. The details.** Title, summary, authors, date, expedition and tags. Write the summary for someone outside
your field: what was done, where, and why it matters.

**4. Who can find it?** **Open** lets anyone download the file. **On request** shows the record to everyone and
the file only to people you approve.

**5. The file.** Up to 50 MB unless your admin changed the limit. The file's real type is read from its
contents, so renaming a file doesn't help.

**Save draft** keeps it for later. Sending it puts it in the queue for review.

## 11. After you submit

<img src="lifecycle.svg" alt="A record goes from draft to submitted, under review, approved and published. A reviewer can send it back." width="100%"/>

| State | Drawn as | What it means | You can |
|---|---|---|---|
| Draft | Dashed line | Only you see it | Edit and submit |
| Submitted | One tick | Waiting for a reviewer | Wait |
| Under review | Doubled line | Someone is reading it | Wait |
| Changes requested | A gap | There is a note for you | Edit and resubmit |
| Approved | Open end | Ready to publish | |
| Published | Solid end | Public | |
| Archived | | No longer listed | |

**What you have added** shows all your records and their notes.

---

## 12. Reviewing

Open **Admin**. The queue is split by state.

1. **Open review** on a submitted record.
2. Check it against the list below.
3. **Approve**, or ask for changes with a note.
4. Publish an approved record when you're ready.

| Check | Ask yourself |
|---|---|
| Title and summary | Would a visitor understand it? |
| Height | Is the sign right? A core at +68 m is in the air. |
| Credit | Are all authors and photographers named? |
| Rights | Are we allowed to publish this? |
| Access | Should it be open? Does it show people or sensitive places? |
| File | Does it open, and is it the right one? |

**You can't review your own records.** Another admin has to. The server enforces this too.

Write notes the author can act on: "Add the core's length to the summary", not "Improve the summary".

## 13. Access requests

**Access requests** lists who wants which file and why. **Approve** opens the file for that person only.
**Turn down** closes the request. Agree with your team how you decide, so that people are treated alike.

## 14. People

**Invite someone** creates a link with a role.

| Role | Can |
|---|---|
| Visitor | Read everything published, request files |
| **Researcher** | Add records and edit their own |
| **Admin** | Review others' records, decide requests, invite people, write posts |

Polaris sends no email. Copy the invitation and pass it on yourself, privately: whoever has the link can
use it. Keep at least two admins, or nobody can review the first one's records.

## 15. History and progress

- **History** shows who decided what, and when. The full version also keeps the last 200 security events.
- **Progress** charts what gets read by height and downloads from each layer. **Show as a table** gives the numbers.

## 16. Outreach: posts and articles

**Outreach** turns a published record into something you can post.

1. Choose the **record to share**.
2. Choose the **channel**: Instagram, X, LinkedIn, YouTube or Website.
3. Choose a **voice**. There are three.
4. Edit the text. The preview updates as you type.
5. **Copy text**, download the **cover picture**, or use **Copy as HTML** for a website article.
6. Schedule it, or press **Mark as posted** once it is out.

Polaris doesn't post for you and has no connection to your social accounts. A schedule is a reminder in the
**Lined up** list. The text is built from the record, so a good summary makes a good post. Read it before you publish.

---

## 17. Start the full version

With Docker:

```bash
docker run -p 127.0.0.1:8787:8787 -e POLARIS_DEMO=1 -v polaris:/data ghcr.io/priyanshusharan-cmd/polaris
```

Open <http://localhost:8787>. The first start prints two demo accounts, a researcher and an admin, with
random passwords. They are shown once. If you lose them, remove the volume (`docker volume rm polaris`,
which **deletes all data**) and start again.

From source, with Node 22.18 or newer:

```bash
git clone https://github.com/priyanshusharan-cmd/polaris.git
cd polaris
npm install
npm run build:app
POLARIS_DEMO=1 npm start
```

## 18. Go live

1. Get a server that runs Docker and has a disk that survives restarts. Hosts with temporary disks lose
   your archive.
2. Put a reverse proxy with HTTPS in front, such as Caddy or nginx.
3. Start with your own admin instead of demo accounts:

```bash
docker run -d --restart unless-stopped \
  -p 127.0.0.1:8787:8787 -v polaris:/data \
  -e PUBLIC_ORIGIN=https://polaris.example.org \
  -e TRUSTED_PROXIES=1 \
  -e ADMIN_EMAIL=you@example.org \
  -e ADMIN_PASSWORD='a long passphrase of your own' \
  ghcr.io/priyanshusharan-cmd/polaris
```

4. Sign in, then start the container again **without** `ADMIN_PASSWORD`. It's only needed once.
5. Invite a second admin.

`compose.yaml` holds a hardened version of the same thing.

## 19. Settings

| Setting | Default | Meaning |
|---|---|---|
| `PUBLIC_ORIGIN` | `http://localhost:8787` | The address people type. Needs `https`, except on your own computer. No path at the end. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | | Create the first admin when there are no accounts |
| `POLARIS_DEMO` | off | `1` creates demo accounts instead |
| `TRUSTED_PROXIES` | 0 | How many proxies stand in front, 0 to 5 |
| `MAX_UPLOAD_MB` | 50 | Largest file, 1 to 2048 |
| `DATA_DIR` | `data`, or `/data` in the container | The database and files |
| `PORT`, `HOST` | 8787, `127.0.0.1` | Where it listens |

A wrong value stops the server with a message that names it.

## 20. Backups and updates

Everything is in `DATA_DIR`: `polaris.db` and the `files` folder. Stop the server, copy both, and start it again.

```bash
docker stop <container>
docker run --rm -v polaris:/data -v "$PWD":/backup alpine tar czf /backup/polaris.tgz -C /data .
docker start <container>
```

Try restoring a backup before you need it. To update, make a backup, run
`docker pull ghcr.io/priyanshusharan-cmd/polaris`, and start a new container on the same volume.

## 21. Working on the code

| Command | Does |
|---|---|
| `npm run dev` | The demo at `http://localhost:3000` |
| `npm run dev:api`, `npm run dev:app` | The full version, in two terminals |
| `npm test` | Server tests, most of them attacks |
| `npm run loadtest` | Up to 500 connections at once |

Start with [DESIGN.md](../DESIGN.md) for how it looks and moves, and [API.md](API.md) for the server.

---

## 22. Troubleshooting

| You see | Do this |
|---|---|
| The home page doesn't move | Reduced motion is on, or the browser lacks WebGL |
| My record isn't in the archive | It isn't published yet. Look under *What you have added*. |
| "You added this record, so another admin has to review it" | Ask another admin |
| My request is gone | It belongs to the browser you used. Ask again. |
| "Your account does not include this" | Your role is researcher. Ask an admin. |
| Too many attempts | Wait as long as the message says |
| Uploads fail | The file is over the limit, or its type isn't allowed |
| Every change is refused after going live | `PUBLIC_ORIGIN` doesn't match the address in the browser |
| Everyone shares one rate limit | Set `TRUSTED_PROXIES` to the number of proxies |
| "There are no accounts yet" in the log | Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` and start again |
| My demo changes vanished | They lived in that browser. Clearing its data removes them. |

## 23. Accessibility

- Everything can be reached with the keyboard.
- States are drawn as patterns, not only colours.
- Charts have a table version.
- With reduced motion, the scene holds still and every record is already open.
- Layers are named in English and Hindi.

## 24. Glossary

| Term | Meaning |
|---|---|
| **Firn** | Old snow on its way to becoming ice |
| **Core** | A cylinder of ice or mud taken by drilling |
| **Origin** | The first part of an address, such as `https://example.org` |
| **Record** | One entry: a report, dataset, paper, picture, film or activity |
| **Reverse proxy** | A server in front that handles HTTPS |
| **Stratum** | Layer. The word used in the API. |

## 25. Questions and answers

**Is this NCPOR's website?** No. It is a hackathon project that answers a problem NCPOR set.

**Can I use it for another field?** Yes. It is MIT licensed. The layers are in `src/lib/strata.ts`.

**Does it scan uploads for viruses?** No. It checks the file type. Scan files yourself before approving them.

**Is there a password reset?** There is no email, so an admin has to help.

**How do I report a security problem?** Privately, through
[GitHub](https://github.com/priyanshusharan-cmd/polaris/security/advisories/new).
