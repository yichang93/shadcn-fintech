import { test } from "node:test"
import assert from "node:assert/strict"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { randomUUID } from "node:crypto"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { findScreen } from "./find-screen.mjs"

test("Require an exact flow, page and state, then resolve competing snapshots explicitly", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "uikb-"))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const labels = ["Activity", "Transactions", "Default"]
  function add() {
    const id = randomUUID()
    writeFileSync(
      join(dir, "uikb-" + id + ".json"),
      JSON.stringify({
        schemaVersion: 1,
        id,
        flow: labels[0],
        screen: labels[1],
        state: labels[2],
        tree: { tag: "body" },
      })
    )
    return id
  }
  const first = add()
  assert.equal(findScreen(dir, ...labels).reference.id, first)
  for (const key of [
    [],
    ["Activity", "Recent", "Default"],
    ["Activity", "Transactions", "Pending"],
    ["Other", "Transactions", "Default"],
  ]) {
    assert.equal(findScreen(dir, ...key).action, "clarify")
  }
  const second = add()
  assert.equal(findScreen(dir, ...labels).matches.length, 2)
  assert.equal(findScreen(dir, ...labels, second).reference.id, second)
  assert.equal(findScreen(dir, ...labels, randomUUID()).action, "clarify")
})
