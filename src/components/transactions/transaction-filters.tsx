"use client"

import { SearchIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface TransactionFiltersProps {
  search: string
  setSearch: (v: string) => void
  categoryFilter: string
  setCategoryFilter: (v: string) => void
  statusFilter: string
  setStatusFilter: (v: string) => void
  typeFilter: string
  setTypeFilter: (v: string) => void
  categories: string[]
}

/** Use the existing controlled search, category, status and type controls together on Transactions. Change only the requested filter and retain the other values. Use all to clear a category, status or type. Keep state in the parent page. The useArgs helper belongs only in stories. Do not add a separate submit step. */
export function TransactionFilters({
  search,
  setSearch,
  categoryFilter,
  setCategoryFilter,
  statusFilter,
  setStatusFilter,
  typeFilter,
  setTypeFilter,
  categories,
}: TransactionFiltersProps) {
  const typeOptions = ["all", "income", "expense"] as const

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Search */}
      <div className="relative w-full sm:min-w-[200px] sm:flex-1">
        <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search transactions"
          placeholder="Search transactions..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-8"
        />
      </div>

      {/* Category */}
      <Select value={categoryFilter} onValueChange={(v) => v && setCategoryFilter(v)}>
        <SelectTrigger aria-label="Category">
          <SelectValue>
            {categoryFilter === "all"
              ? "All categories"
              : categoryFilter[0].toUpperCase() + categoryFilter.slice(1)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Categories</SelectItem>
          {categories.map((cat) => (
            <SelectItem key={cat} value={cat}>
              {cat}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Status */}
      <Select value={statusFilter} onValueChange={(v) => v && setStatusFilter(v)}>
        <SelectTrigger aria-label="Status">
          <SelectValue>
            {statusFilter === "all"
              ? "All statuses"
              : statusFilter[0].toUpperCase() + statusFilter.slice(1)}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Statuses</SelectItem>
          <SelectItem value="completed">Completed</SelectItem>
          <SelectItem value="pending">Pending</SelectItem>
          <SelectItem value="failed">Failed</SelectItem>
        </SelectContent>
      </Select>

      {/* Type Toggle */}
      <div className="flex items-center rounded-lg border border-border p-0.5">
        {typeOptions.map((opt) => (
          <button
            key={opt}
            aria-pressed={typeFilter === opt}
            onClick={() => setTypeFilter(opt)}
            className={cn(
              "rounded-md px-3 py-1 text-sm font-medium capitalize transition-colors",
              typeFilter === opt
                ? "bg-filter-selected text-filter-label"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  )
}
