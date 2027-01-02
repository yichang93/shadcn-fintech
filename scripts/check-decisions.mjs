import assert from "node:assert/strict"
import { test } from "node:test"
import { decide, aboveMinimum, parseMinimum } from "../src/stories/guidelines/decisions.mjs"

const screen = "/transactions"
const request = "pending-expenses"
const threshold = "pending-expenses-over-100"

test("Reuse or extend only what is missing", () => {
  const existing = decide({ screen, request })
  assert.equal(existing.action, "reuse")
  assert.deepEqual(existing.reuse, ["finance-transactionfilters"])
  assert.deepEqual(existing.add, [])
  const extra = decide({ screen, request: threshold })
  assert.equal(extra.action, "extend")
  assert.deepEqual(extra.reuse, existing.reuse)
  assert.deepEqual(extra.add, ["components-input"])
})

test("Unknown screens, unsupported requests and behaviour conflicts require clarification", () => {
  for (const input of [
    { request },
    { screen: "/transfers", request },
    { screen, request: "other" },
    { screen, request, conflict: true },
  ]) {
    const result = decide(input)
    assert.equal(result.action, "clarify")
    assert(result.question)
    assert.deepEqual(result.add, [])
  }
})

test("A dashboard status request requires data even if a threshold is specified", () => {
  for (const intent of [request, threshold]) {
    const result = decide({ screen: "/dashboard", request: intent })
    assert.equal(result.action, "blocked")
    assert.match(result.question, /status/)
    assert.deepEqual(result.reuse, [])
    assert.deepEqual(result.add, [])
  }
})

test("Over is exclusive and works on signed expenses", () => {
  const minimum = parseMinimum("100.00")
  assert.equal(minimum, 10000)
  assert.equal(aboveMinimum(-100, minimum), false)
  assert.equal(aboveMinimum(-100.01, minimum), true)
  assert.equal(aboveMinimum(-99.99, minimum), false)
  assert.equal(aboveMinimum(-0.29, parseMinimum("0.29")), false)
  assert.equal(aboveMinimum(-389, minimum), true)
  assert.equal(aboveMinimum(-10, minimum), false)
})

test("Blank clears the amount filter and invalid input pauses it", () => {
  assert.equal(parseMinimum(" "), null)
  assert.equal(parseMinimum("0"), 0)
  assert.equal(aboveMinimum(-10, parseMinimum("")), true)
  for (const value of ["-1", "1.001", "USD", "NaN", "1e2"]) {
    assert.equal(parseMinimum(value), undefined)
    assert.equal(aboveMinimum(-10, parseMinimum(value)), true)
  }
})
