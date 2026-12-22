import assert from "node:assert/strict";
import { test } from "node:test";
import { report, setup } from "./helpers.ts";

const PDF = "%PDF-1.7\n1 0 obj\n<<>>\nendobj\n";

test("a record travels from draft to published, and only then becomes public", async () => {
  const { call, login, upload } = await setup();
  const asha = await login("asha"), meera = await login("meera");
  const made = await call("POST", "/api/resources", { cookie: asha, json: report() });
  assert.equal(made.status, 201);
  const { resource } = await made.json();
  const at = `/api/resources/${resource.id}`;
  assert.equal(resource.status, "draft");
  assert.equal((await call("GET", at)).status, 404);
  assert.equal((await upload(resource.id, asha, PDF, "Ñotes (final).exe")).status, 201);

  const move = (to: string, cookie: string, note?: string) => call("POST", `${at}/transition`, { cookie, json: { to, note } });
  assert.equal((await move("submitted", asha)).status, 200);
  assert.equal((await move("under_review", meera)).status, 200);
  assert.equal((await move("revision", meera)).status, 422, "changes need a reason");
  assert.equal((await move("revision", meera, "Add the station coordinates.")).status, 200);
  assert.equal((await call("PUT", at, { cookie: asha, json: report({ title: "Winter traverse field notes, v2" }) })).status, 200);
  for (const [to, who] of [["submitted", asha], ["under_review", meera], ["approved", meera], ["published", meera]]) assert.equal((await move(to, who)).status, 200, to);

  const seen = await (await call("GET", at)).json();
  assert.equal(seen.resource.title, "Winter traverse field notes, v2");
  const file = await call("GET", `${at}/file`);
  assert.equal(await file.text(), PDF);
  assert.match(file.headers.get("content-disposition")!, /^attachment;.*%C3%91otes%20final\.pdf$/);
  const { history } = await (await call("GET", "/api/history", { cookie: asha })).json();
  assert.equal(history.length, 7);
  assert.equal(history[0].to, "published");
});

test("search finds words, prefixes and accents, filters by layer and pages", async () => {
  const { call } = await setup();
  const get = async (q: string) => (await call("GET", `/api/resources?${q}`)).json();
  assert.ok((await get("q=krill")).resources.every((r: { status: string }) => r.status === "published"));
  assert.ok((await get("q=auror")).total >= 2);
  assert.ok((await get("q=s.%20menon")).total >= 1);
  const ice = await get("stratum=ice");
  assert.ok(ice.total > 0 && ice.resources.every((r: { stratum: string }) => r.stratum === "ice"));
  const heights = (await get("sort=height&size=100")).resources.map((r: { heightM: number }) => r.heightM);
  assert.deepEqual(heights, [...heights].sort((a, b) => b - a));
  const [one, two] = [await get("size=3&page=1"), await get("size=3&page=2")];
  assert.equal(one.resources.length, 3);
  assert.notEqual(one.resources[0].id, two.resources[0].id);
  assert.equal((await get("q=%22%22%22")).total, 0);
});

test("a restricted file opens only for an approved request, and only that record", async () => {
  const { call, login, db } = await setup();
  const meera = await login("meera");
  const id = "d-kongsfjorden-mooring";
  assert.equal((await call("GET", `/api/resources/${id}/file`)).status, 403);
  const made = await call("POST", `/api/resources/${id}/requests`, { json: { name: "Tara Bose", email: "tara@example.org", affiliation: "IIT Madras", purpose: "Comparing fjord heat content across winters." } });
  assert.equal(made.status, 201);
  const { ref } = await made.json();
  const headers = { "x-request-ref": ref };
  assert.equal((await (await call("GET", "/api/requests/status", { headers })).json()).decision, "pending");
  assert.equal((await call("GET", `/api/resources/${id}/file`, { headers })).status, 403);
  const { requests } = await (await call("GET", "/api/admin/requests", { cookie: meera })).json();
  assert.equal(requests[0].email, "tara@example.org");
  assert.equal((await call("POST", `/api/admin/requests/${requests[0].id}`, { cookie: meera, json: { decision: "approved" } })).status, 200);
  assert.equal((await call("GET", `/api/resources/${id}/file`, { headers })).status, 404, "allowed through; the sample record has no file");
  assert.equal((await call("GET", "/api/resources/r-maitri2-site/file", { headers })).status, 403, "the grant is for one record");
  db.exec("UPDATE access_requests SET decided_at = 0");
  assert.equal((await call("GET", `/api/resources/${id}/file`, { headers })).status, 403, "grants expire");
});

test("an invitation makes one account, once", async () => {
  const { call, login } = await setup();
  const meera = await login("meera");
  const { link } = await (await call("POST", "/api/admin/invites", { cookie: meera, json: { email: "new@example.org", role: "researcher" } })).json();
  const token = link.split("#invite=")[1];
  const accept = (password: string) => call("POST", "/api/invites/accept", { json: { token, name: "New Person", password } });
  assert.equal((await accept("password1234")).status, 422);
  const both = await Promise.all([accept("fjord-window-climb"), accept("fjord-window-climb")]);
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 404]);
});

test("posts are drafted, scheduled and removed by admins", async () => {
  const { call, login } = await setup();
  const meera = await login("meera"), asha = await login("asha");
  const post = { resourceId: "p-firn-dml", channel: "x", text: "Sixty-eight metres of snow, one year at a time.", hashtags: ["#Polaris"], status: "draft" };
  assert.equal((await call("POST", "/api/posts", { cookie: asha, json: post })).status, 403);
  assert.equal((await call("POST", "/api/posts", { cookie: meera, json: { ...post, resourceId: "p-krill-draft" } })).status, 409);
  const made = await (await call("POST", "/api/posts", { cookie: meera, json: post })).json();
  const at = `/api/posts/${made.post.id}`;
  const patched = await (await call("PATCH", at, { cookie: meera, json: { status: "scheduled", scheduledFor: "2027-01-05T09:30" } })).json();
  assert.equal(patched.post.status, "scheduled");
  assert.equal((await call("DELETE", at, { cookie: meera })).status, 200);
  assert.equal((await call("DELETE", at, { cookie: meera })).status, 404);
});
