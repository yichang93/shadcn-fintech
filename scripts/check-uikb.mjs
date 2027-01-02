import { test } from "node:test"
import assert from "node:assert/strict"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { randomUUID } from "node:crypto"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { suggestLabels, lookup } from "../extensions/uikb/references.mjs"
import { connect } from "../extensions/uikb/shared.mjs"
import { findScreen } from "./find-screen.mjs"

test("Require an exact flow, page and state, choose the newest and keep history", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "uikb-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const labels = ["Activity", "Transactions", "Default"]
  function add(capturedAt) {
    const id = randomUUID()
    writeFileSync(
      join(dir, "uikb-" + id + ".json"),
      JSON.stringify({
        schemaVersion: 2,
        capturedAt,
        id,
        flow: labels[0],
        screen: labels[1],
        state: labels[2],
        tree: { tag: "body" },
      })
    )
    return id
  }
  const first = add("2027-01-01T00:00:00Z")
  assert.equal(findScreen(dir, ...labels).reference.id, first)
  for (const key of [
    [],
    ["Activity", "Recent", "Default"],
    ["Activity", "Transactions", "Pending"],
    ["Other", "Transactions", "Default"],
  ]) {
    assert.equal(findScreen(dir, ...key).action, "clarify")
  }
  const second = add("2027-01-02T00:00:00Z")
  assert.equal(findScreen(dir, ...labels).versions, 2)
  assert.equal(findScreen(dir, ...labels).reference.id, second)
  assert.equal(findScreen(dir, ...labels, first).reference.id, first)
  assert.equal(findScreen(dir, ...labels, second).reference.id, second)
  assert.equal(findScreen(dir, ...labels, randomUUID()).action, "clarify")
})

test("Suggest editable names and require confirmation for related terminology", () => {
  const labels = suggestLabels({
    source: { path: "/transactions" },
    tree: {
      children: [
        { role: "combobox", children: [{ slot: "select-value", text: "Pending" }] },
        { "aria-pressed": "true", text: "Expense" },
      ],
    },
  })
  assert.deepEqual(labels, { flow: "Activity", screen: "Transactions", state: "Pending expenses" })
  const records = [
    { ...labels, id: "a", capturedAt: "2027-01-01" },
    { ...labels, id: "b", capturedAt: "2027-01-02" },
  ]
  const related = lookup(records, {
    flow: "Activity",
    screen: "Ledger",
    state: "Processing debits",
  })
  assert.equal(related.action, "clarify")
  assert.deepEqual(related.matches, [records[1]])
  assert.equal(lookup(records, labels).reference.id, "b")
})

test("Shared storage uses member auth, uploads a private PNG and compensates for failed inserts", async (t) => {
  const url = "https://example.supabase.co",
    key = "sb_publishable_demo",
    uid = randomUUID(),
    id = randomUUID()
  const png = "data:image/png;base64,YQ=="
  const item = {
    id,
    flow: "Activity",
    screen: "Transactions",
    state: "Default",
    capturedAt: "2027-01-02",
    viewport: { width: 900 },
    tree: { tag: "body" },
    png,
  }
  let row,
    fail = false,
    cleaned = false
  const native = globalThis.fetch
  t.mock.method(globalThis, "fetch", async (path, options) => {
    if (path === png) return native(path)
    assert(path.startsWith(url + "/"))
    assert.equal(options.headers.apikey, key)
    if (path.includes("/auth/")) return Response.json({ access_token: "demo", user: { id: uid } })
    assert.equal(options.headers.Authorization, "Bearer demo")
    if (path.includes("uikb_members")) return Response.json([{ user_id: uid }])
    if (path.includes("/storage/")) {
      if (options.method === "DELETE") {
        cleaned = true
        return Response.json([])
      }
      assert(path.endsWith(uid + "/" + id + ".png"))
      if (options.method === "GET")
        return new Response("a", { headers: { "Content-Type": "image/png" } })
      assert.equal(options.body.type, "image/png")
      return Response.json({})
    }
    if (options.method === "POST") {
      if (fail) return new Response(null, { status: 403 })
      row = JSON.parse(options.body)
      assert(!("png" in row.record))
      return new Response(null, { status: 201 })
    }
    return Response.json(path.includes("offset=1") ? [] : [{ ...row, author: uid }])
  })
  await assert.rejects(connect(url, "sb_secret_demo", "a", "b"), /publishable/)
  const client = await connect(url, key, "a", "b")
  await client.share(item)
  assert.equal((await client.list()).length, 1)
  assert.deepEqual(await client.load(id), item)
  fail = true
  await assert.rejects(client.share(item), /403/)
  assert(cleaned)
})

test("Remembered sessions rotate once across tabs, forget on logout and never persist passwords", async (t) => {
  const { restore } = await import("../extensions/uikb/shared.mjs")
  const data = {}
  let refreshes = 0,
    revoked = false,
    offline = false
  const previous = globalThis.chrome
  globalThis.chrome = {
    storage: {
      local: {
        async setAccessLevel({ accessLevel }) {
          assert.equal(accessLevel, "TRUSTED_CONTEXTS")
        },
        async get() {
          return structuredClone(data)
        },
        async set(values) {
          Object.assign(data, structuredClone(values))
        },
        async remove(key) {
          delete data[key]
        },
      },
    },
  }
  t.after(() => {
    if (previous) globalThis.chrome = previous
    else delete globalThis.chrome
  })
  const login = [
    "https://example.supabase.co",
    "sb_publishable_demo",
    "member@example.invalid",
    "private-pass",
  ]
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url.includes("grant_type=")) {
      if (url.includes("refresh_token")) {
        if (offline) throw Error("Offline")
        if (revoked) return new Response(null, { status: 400 })
        assert.equal(JSON.parse(options.body).refresh_token, "refresh-" + refreshes)
        refreshes++
      }
      return Response.json({
        access_token: "token-" + refreshes,
        refresh_token: "refresh-" + refreshes,
        user: { id: "member" },
        expires_in: 3600,
      })
    }
    assert.equal(options.headers.Authorization, "Bearer token-" + refreshes)
    return Response.json(url.includes("members") ? [{ user_id: "member" }] : [])
  })
  const old = await connect(...login, true)
  assert(!JSON.stringify(data).includes(login[3]))
  const saved = () => Object.values(data)[0]
  saved().expires = 1
  const [a, b] = await Promise.all([restore(), restore()])
  assert.equal(refreshes, 1)
  assert.equal(a.email, login[2])
  await b.list()
  await a.logout()
  assert.equal(await restore(), null)
  await assert.rejects(old.list(), /Sign in again/)
  const temporary = await connect(...login, false)
  await temporary.list()
  assert.equal(await restore(), null)
  await connect(...login, true)
  saved().expires = 1
  offline = true
  await assert.rejects(restore(), /Offline/)
  assert(saved())
  offline = false
  revoked = true
  await assert.rejects(restore(), /Sign in again/)
  assert.equal(await restore(), null)
})
