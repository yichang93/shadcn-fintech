// Structured inputs only. The caller must resolve the target from explicit evidence.
const clarify = (reason, question) => ({ action: "clarify", reason, question, reuse: [], add: [] })

/**
 * @param {{screen?: string, request?: string, conflict?: boolean}} input
 */
export function decide({ screen, request, conflict = false } = {}) {
  if (screen && screen !== "/transactions" && screen !== "/dashboard") {
    return clarify(
      "This screen has no verified rules yet.",
      "Can you share the relevant screen and the fields available for filtering?"
    )
  }
  if (!screen) {
    return clarify(
      "Recent activity can refer to two different lists.",
      "Do you mean the Transactions page or Recent Transactions on the Dashboard?"
    )
  }
  if (request !== "pending-expenses" && request !== "pending-expenses-over-100") {
    return clarify(
      "The requested behaviour is outside these two examples.",
      "Which records should appear and what should change on this screen?"
    )
  }
  if (screen === "/dashboard") {
    return {
      action: "blocked",
      reason: "Recent Transactions uses a separate dataset without a status field.",
      question: "Which source supplies a reliable status for each dashboard record?",
      reuse: [],
      add: [],
    }
  }
  if (conflict) {
    return clarify(
      "The requested interaction conflicts with instant filtering.",
      "Should this change when all filters take effect, or keep the current instant behaviour?"
    )
  }
  const reuse = ["finance-transactionfilters"]
  if (request === "pending-expenses") {
    return {
      action: "reuse",
      reason: "Status and type already cover this request. Choose Pending and Expense.",
      reuse,
      add: [],
    }
  }
  return {
    action: "extend",
    reason: "Keep Pending and Expense. Only the minimum amount is missing.",
    reuse,
    add: ["components-input"],
  }
}

/** @param {string} text */
export function parseMinimum(text) {
  const value = text.trim()
  if (!value) return null
  if (!/^\d+(?:\.\d{0,2})?$/.test(value)) return undefined
  const [dollars, fraction = ""] = value.split(".")
  const cents = Number(dollars) * 100 + Number(fraction.padEnd(2, "0"))
  return Number.isSafeInteger(cents) ? cents : undefined
}

/**
 * @param {number} signedUSD
 * @param {number | null | undefined} minimumCents
 */
export function aboveMinimum(signedUSD, minimumCents) {
  return minimumCents == null || Math.round(Math.abs(signedUSD) * 100) > minimumCents
}
