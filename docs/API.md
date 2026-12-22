# API

The full version serves these under `/api`. Requests and answers are JSON unless noted. Changes need the site's `Origin` header and, apart from access requests, a signed-in session cookie.

Errors look like `{ "error": "What went wrong, in words" }`. Validation errors add `fields`, and rate limits add `retryAfter` in seconds.

| Method and path | Who | What |
|---|---|---|
| `GET /health` | anyone | `{ "ok": true }` |
| `GET /session` | anyone | The signed-in user, or `null` |
| `POST /session` | anyone | Sign in with `email` and `password` |
| `DELETE /session` | anyone | Sign out |
| `POST /invites/accept` | holder of an invitation | Create an account with `token`, `name`, `password` |
| `GET /resources` | anyone | Search. `q`, `type`, `stratum`, `access`, `sort` (`newest`, `oldest`, `height`, `views`), `page`, `size` up to 100 |
| `GET /resources/:id` | anyone, if published | One record |
| `POST /resources` | researcher, admin | Add a draft |
| `PUT /resources/:id` | its author | Edit a draft or a record sent back |
| `POST /resources/:id/transition` | see below | Move it along with `to`, and `note` when asking for changes |
| `PUT /resources/:id/file` | its author | Attach a file: raw bytes, with `X-File-Name` |
| `GET /resources/:id/file` | anyone, or an approved request | Download. For restricted files send `X-Request-Ref` |
| `POST /resources/:id/requests` | anyone | Ask for a restricted file. Answers with a `ref` that is shown once |
| `GET /requests/status` | holder of a `ref` | Send it as `X-Request-Ref` |
| `GET /mine`, `GET /history` | researcher, admin | Own records, and review decisions |
| `GET /posts`, `POST /posts`, `PATCH /posts/:id`, `DELETE /posts/:id` | admin | Outreach posts |
| `GET /admin/users`, `PATCH /admin/users/:id`, `POST /admin/invites` | admin | People |
| `GET /admin/requests`, `POST /admin/requests/:id` | admin | Decide access requests |
| `GET /admin/audit` | admin | The last 200 events |
| `GET /stats` | anyone | Counts by type and layer |

Outside `/api`, `/feed.xml` and `/feed.json` list the 50 newest published records.

## Moving a record

| From | To | Who |
|---|---|---|
| `draft`, `revision` | `submitted` | its author |
| `submitted` | `under_review` | an admin who did not add it |
| `under_review` | `approved`, or `revision` with a note | an admin who did not add it |
| `approved` | `published` | an admin who did not add it |
| `published` | `archived` | an admin who did not add it |

Anything else answers `409` with the record's present `status`.

## A record

```json
{
  "id": "p-firn-dml",
  "type": "publication",
  "title": "Accumulation variability across Dronning Maud Land from a 68 m firn core",
  "stratum": "ice",
  "heightM": -68,
  "status": "published",
  "access": "open"
}
```

`type` is `report`, `dataset`, `publication`, `media` or `activity`, and each adds its own fields: see [`src/lib/types.ts`](../src/lib/types.ts). `stratum` is `air`, `surface`, `ice`, `sea` or `bed`. `heightM` is metres above or below the local ground, ice or sea surface.
