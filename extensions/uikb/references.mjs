const clean = (value) => value.trim().toLowerCase().replace(/\s+/g, " ")
const keys = ["flow", "screen", "state"]
export const identity = (item) => JSON.stringify(keys.map((k) => clean(item[k])))
export function newest(a, b) {
  return Date.parse(b.capturedAt) - Date.parse(a.capturedAt) || b.id.localeCompare(a.id)
}
export function suggestLabels(item) {
  const segments = item.source.path.split("/").filter(Boolean)
  const title = (s) =>
    s
      .replace(/[-_]+/g, " ")
      .replace(/^./, (c) => c.toUpperCase())
      .slice(0, 70)
  const text = [],
    active = []
  function visit(n) {
    if (n.text) text.push(n.text)
    if (n["aria-pressed"] === "true" && n.text && clean(n.text) !== "all") active.push(n.text)
    if (n.role === "combobox") {
      const value = n.children?.find((child) => child.slot === "select-value")?.text
      if (value && !/^all\b/i.test(value)) active.push(value)
    }
    n.children?.forEach(visit)
  }
  visit(item.tree)
  const route = segments.at(-1)
  const screen =
    { transactions: "Transactions", dashboard: "Dashboard" }[route] ||
    item.heading ||
    title(route || "Home")
  const flow =
    {
      transactions: "Activity",
      dashboard: "Overview",
      accounts: "Accounts",
      transfers: "Transfers",
    }[route] || title(segments.at(-2) || "")
  let state = active.join(" · ") || "Default"
  if (/no matching results|no transactions found/i.test(text.join(" "))) state = "Empty"
  else if (route === "dashboard" && text.includes("Recent Transactions"))
    state = "Recent transactions"
  else if (
    active.length === 2 &&
    active.some((v) => /^pending$/i.test(v)) &&
    active.some((v) => /^expense$/i.test(v))
  )
    state = "Pending expenses"
  return { flow, screen, state: state.slice(0, 70) }
}

// A small offline concept dictionary for this product. A related term never authorizes selection.
const concepts = [
  ["transactions", "transaction", "ledger", "purchases", "history", "payments", "activity"],
  ["dashboard", "overview", "home", "summary"],
  ["expense", "expenses", "spending", "outgoing", "debits", "outflows"],
  ["pending", "processing", "awaiting", "unsettled"],
  ["income", "received", "incoming", "credits", "inflows"],
  ["empty", "none", "zero"],
  ["default", "initial", "normal"],
  ["transfers", "remittance", "send"],
  ["accounts", "wallets", "wallet"],
]
function terms(value) {
  return new Set(
    (clean(value).match(/[\p{L}\p{N}]+/gu) || []).map((word) => {
      const group = concepts.find((list) => list.includes(word))
      return group?.[0] || word
    })
  )
}
export function rank(query, items) {
  const target = terms(query)
  return items
    .map((item) => {
      const words = terms(keys.map((k) => item[k]).join(" "))
      const hits = [...target].filter((t) => words.has(t)).length
      return { item, score: hits / Math.max(1, words.size + target.size - hits) }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || newest(a.item, b.item))
    .map((x) => x.item)
}
export function lookup(items, labels, id) {
  const matches = items
    .filter((x) => identity(x) === identity(labels) && (!id || id === x.id))
    .sort(newest)
  if (matches.length) return { action: "inspect", reference: matches[0], versions: matches.length }
  const unique = [
    ...new Map(
      [...items]
        .sort(newest)
        .reverse()
        .map((r) => [identity(r), r])
    ).values(),
  ]
  return {
    action: "clarify",
    reason: "No exact match. Confirm a suggested screen before use.",
    matches: rank(keys.map((k) => labels[k]).join(" "), unique).slice(0, 5),
  }
}
