# Security

Please report a problem privately through [GitHub's security advisories](https://github.com/priyanshusharan-cmd/polaris/security/advisories/new), not in a public issue.

## What protects what

| Risk | What stops it |
|---|---|
| SQL and search injection | Every query is parameterised. Search words are quoted before they reach the full-text index, so operators are only ever text |
| Cross-site scripting | React escapes all text. Each page's policy allows only its own scripts, by hash. Uploads are always sent as downloads, inside a sandbox |
| Cross-site request forgery | `SameSite=Strict` cookie, and every change must carry the site's own `Origin` |
| Password guessing | scrypt, limits by address and by account, the same answer and the same delay for unknown accounts |
| Stolen database | Sessions, invitations and access references are stored only as SHA-256 digests of 256-bit tokens |
| Privilege escalation | Unknown fields are refused. Roles are checked on the server for every request. Hidden records answer 404 |
| Skipping review | The state machine runs inside a transaction. Admins cannot review what they added |
| Hostile files | The type is read from the bytes. The size is counted as it arrives. Names on disk are random |
| Path traversal | The site is a fixed list of files read at start-up |
| Exhaustion | Limits on body size, connections, header time and parallel hashing, and a bounded rate-limit table |

## Found by attacking it

[`attack.test.ts`](server/test/attack.test.ts) and [`socket.test.ts`](server/test/socket.test.ts) play the attacker and run on every push. Writing them turned up three real faults, all fixed:

1. **A crash on hang-up.** Dropping a download half way left a file handle open, and Node later treated that as fatal. A few abandoned downloads could stop the server. Files are now opened only when the first byte is wanted and closed when the reader leaves.
2. **A slow disk leak.** An upload that lied about its size was refused, but its partial file stayed behind.
3. **Patient clients.** Node looks for stalled connections every 30 seconds, long enough to hold many open. Polaris looks every 5.

## Limits to know about

- Rate limits live in memory, so they are per server and reset when it restarts.
- There is no email. Invitations and access references are passed on by hand.
- Uploads are checked by type, not scanned for malware.
- The GitHub Pages demo has no server. Its roles are for trying things out and protect nothing.
