import { useState } from "react"
import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect } from "storybook/test"
import { fullTransactions } from "@/data/seed"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { TransactionFilters } from "@/components/transactions/transaction-filters"
import { TransactionSummary } from "@/components/transactions/transaction-summary"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { StatusBadge } from "@/components/status-badge"
import { decide, aboveMinimum, parseMinimum } from "./decisions.mjs"

const scenarios = [
  { label: "Existing controls", screen: "/transactions", request: "pending-expenses" },
  { label: "Amount threshold", screen: "/transactions", request: "pending-expenses-over-100" },
  { label: "Unclear screen", screen: "", request: "pending-expenses" },
  { label: "Missing data", screen: "/dashboard", request: "pending-expenses" },
  {
    label: "Conflicting behaviour",
    screen: "/transactions",
    request: "pending-expenses",
    conflict: true,
  },
]
const categories = Array.from(new Set(fullTransactions.map((t) => t.category))).sort()
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  signDisplay: "always",
})

function Example({ extended }: { extended: boolean }) {
  const [search, setSearch] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("pending")
  const [typeFilter, setTypeFilter] = useState("expense")
  const [value, setValue] = useState("100")
  const minimum = extended ? parseMinimum(value) : null
  const rows = fullTransactions.filter(
    (t) =>
      [t.merchant, t.transactionId, t.category].some((v) =>
        v.toLowerCase().includes(search.toLowerCase())
      ) &&
      (categoryFilter === "all" || categoryFilter === t.category) &&
      (statusFilter === "all" || statusFilter === t.status) &&
      (typeFilter === "all" || typeFilter === t.type) &&
      aboveMinimum(t.amount, minimum)
  )
  return (
    <section className="space-y-4">
      <h2 className="font-semibold">Filter preview</h2>
      <TransactionSummary transactions={rows} />
      <TransactionFilters
        {...{
          search,
          setSearch,
          categoryFilter,
          setCategoryFilter,
          statusFilter,
          setStatusFilter,
          typeFilter,
          setTypeFilter,
          categories,
        }}
      />
      {extended && (
        <div className="space-y-2 rounded-xl border bg-card p-4 text-sm">
          <label htmlFor="threshold" className="font-medium">
            Amount over (USD)
          </label>
          <div className="flex items-center gap-2">
            <Input
              id="threshold"
              className="max-w-48"
              inputMode="decimal"
              aria-invalid={minimum === undefined}
              aria-describedby="hint"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
            <Button variant="outline" disabled={!value} onClick={() => setValue("")}>
              Clear amount
            </Button>
          </div>
          <p
            className={minimum === undefined ? "text-destructive" : "text-muted-foreground"}
            id="hint"
            aria-live="polite"
          >
            {minimum === undefined
              ? "Enter zero or more with up to two decimal places. Amount filter paused."
              : "For example, entering 100 includes a $389 expense and excludes a $100 expense."}
          </p>
        </div>
      )}
      <Table aria-label="Matching transactions">
        <TableHeader>
          <TableRow>
            <TableHead>Merchant</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((t) => (
            <TableRow key={t.id}>
              <TableCell>{t.merchant}</TableCell>
              <TableCell>
                <StatusBadge status={t.status} />
              </TableCell>
              <TableCell
                className={`text-right tabular-nums ${t.type === "expense" ? "text-expense" : "text-income"}`}
              >
                {usd.format(t.amount)}
              </TableCell>
            </TableRow>
          ))}
          {!rows.length && (
            <TableRow>
              <TableCell colSpan={3} className="text-center">
                No matches. Clear a filter or try another search.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </section>
  )
}

function CompareDecisions() {
  const [index, setIndex] = useState(0)
  const scenario = scenarios[index]
  const result = decide(scenario)
  const extend = result.action === "extend"
  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">What needs to change?</h1>
      <div className="flex flex-wrap gap-2">
        {scenarios.map(({ label }, i) => (
          <Button
            key={label}
            variant={index === i ? "default" : "outline"}
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          >
            {label}
          </Button>
        ))}
      </div>
      <section className="space-y-3 rounded-xl border bg-card p-4" aria-live="polite">
        <p className="font-mono text-xs text-muted-foreground">
          {scenario.screen || "Recent activity"} · Rule-based example
        </p>
        <h2 className="text-lg font-semibold">
          Show pending expenses{scenario.request.endsWith("100") ? " over $100" : ""}
          {scenario.conflict ? " with an Apply button" : ""}.
        </h2>
        <p>
          <strong className="mr-2 capitalize text-primary">{result.action}</strong>
          {result.reason}
        </p>
        {"question" in result && <p className="font-medium">{result.question}</p>}
      </section>
      {(extend || result.action === "reuse") && <Example key={index} extended={extend} />}
    </main>
  )
}

const meta = {
  title: "Guidelines/Decision examples",
  tags: ["!autodocs"],
  render: () => <CompareDecisions />,
} satisfies Meta
export default meta
export const Compare: StoryObj<typeof meta> = {}
export const VerifyThreshold: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Amount threshold" }))
    await expect(canvas.queryByText("Notion")).toBeNull()
    await expect(canvas.getByText("Delta Airlines")).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Clear amount" }))
    await expect(canvas.getByText("Notion")).toBeVisible()
    await userEvent.type(canvas.getByLabelText("Amount over (USD)"), "389")
    await expect(canvas.getByText(/No matches/)).toBeVisible()
    await userEvent.click(canvas.getByRole("button", { name: "Missing data" }))
    await expect(canvas.queryByRole("table")).toBeNull()
    await expect(canvas.getByText("blocked")).toBeVisible()
  },
}
