"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowUpRightIcon, LandmarkIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StatusBadge } from "@/components/status-badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const sample = [
  { name: "Studio payout", amount: "+$2,400.00", status: "completed" },
  { name: "Delta Airlines", amount: "−$389.00", status: "pending" },
  { name: "Cloud hosting", amount: "−$24.00", status: "failed" },
] as const

export default function Foundations() {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("All statuses")
  const rows = sample.filter(
    (row) =>
      row.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (status === "All statuses" || row.status === status.toLowerCase())
  )
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 pb-8 pt-2 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Design foundations</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Switch the brand or colour mode above to compare the same components.
          </p>
        </div>
        <Button render={<Link href="/transactions" />}>
          View transactions <ArrowUpRightIcon />
        </Button>
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="flex min-h-48 flex-col justify-between rounded-xl bg-button-fill p-5 text-button-label lg:col-span-2">
          <div className="flex justify-between">
            <LandmarkIcon />
            <span className="font-mono text-xs">--action</span>
          </div>
          <div>
            <p className="text-3xl font-semibold tracking-tight in-[[data-brand=original]]:hidden">
              Cyan 300
            </p>
            <p className="text-3xl font-semibold tracking-tight in-[[data-brand=cyan]]:hidden">
              Original
            </p>
            <p className="mt-1 text-sm">Primary actions and selected filters</p>
          </div>
        </div>
        <section className="space-y-4 rounded-xl border bg-card p-5 lg:col-span-3">
          <h2 className="font-semibold">Interaction states</h2>
          <div className="flex flex-wrap gap-3 text-xs">
            {Object.entries({
              Default: "bg-button-fill",
              Hover: "bg-action-hover",
              Pressed: "bg-action-pressed",
              Focus: "bg-button-fill outline-2 outline-offset-2 outline-ring",
              Disabled: "bg-button-fill opacity-50",
            }).map(([label, fill]) => (
              <span
                key={label}
                className={`rounded-lg px-3 py-2 font-medium text-button-label ${fill}`}
              >
                {label}
              </span>
            ))}
          </div>
          <h2 className="text-sm font-medium">Chart series</h2>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <div className="flex-1" key={i}>
                <div className="h-4 rounded-sm" style={{ backgroundColor: `var(--chart-${i})` }} />
                <span className="font-mono text-xs text-muted-foreground">chart-{i}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto font-semibold">Transaction states</h2>
          <Input
            className="w-full sm:w-48"
            aria-label="Search sample"
            placeholder="Search sample"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Select value={status} onValueChange={(v) => v && setStatus(v)}>
            <SelectTrigger aria-label="Status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["All statuses", "Completed", "Pending", "Failed"].map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            disabled={!query && status === "All statuses"}
            onClick={() => {
              setQuery("")
              setStatus("All statuses")
            }}
          >
            Reset
          </Button>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Transaction</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.name}>
                <TableCell className="whitespace-normal font-medium">{row.name}</TableCell>
                <TableCell>
                  <StatusBadge status={row.status} />
                </TableCell>
                <TableCell
                  className={`text-right font-medium tabular-nums ${row.amount.startsWith("+") ? "text-income" : "text-expense"}`}
                >
                  {row.amount}
                </TableCell>
              </TableRow>
            ))}
            {!rows.length && (
              <TableRow>
                <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
                  No matching transactions. Reset the filters to see all three.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>
      <div className="grid gap-4 sm:grid-cols-2">
        <section className="space-y-3 rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Typography</h2>
          <p className="text-2xl font-semibold tracking-tight tabular-nums">$12,450.00</p>
          <p className="text-sm">Geist Sans · Tabular figures for amounts</p>
          <p className="font-mono text-xs text-muted-foreground">Geist Mono · TXN-40825</p>
        </section>
        <section className="space-y-3 rounded-xl border bg-card p-5">
          <h2 className="font-semibold">Spacing and radius</h2>
          <div className="flex items-end gap-4">
            {[4, 8, 12, 16, 24, 32].map((n) => (
              <div key={n} className="text-center font-mono text-xs">
                <div style={{ width: n, height: n }} className="mx-auto mb-1 bg-primary" />
                {n}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {Object.entries({
              Small: "rounded-sm",
              Medium: "rounded-md",
              Large: "rounded-lg",
              Card: "rounded-xl",
            }).map(([name, style]) => (
              <span key={name} className={`border bg-muted px-3 py-2 ${style}`}>
                {name}
              </span>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
