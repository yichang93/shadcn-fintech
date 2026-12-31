# C0.1 · Fintech design system baseline

Source snapshot `a905058c75a840896d27a16991f2e7cc1ca06f3f` · 31 December 2026

**Start with Transactions.** It has working search, filters, summaries and CSV export. Use the dashboard’s Recent Transactions widget as a second reference to test whether an agent can identify the right screen. Keep the original routes as an unmodified comparison while developing the brand theme.

## Run and reproduce

Use pnpm 10 as in [CI](../../.github/workflows/ci.yml). Local verification used Node 24.24.0 and pnpm 10.32.1. CI specifies Node 20. In a clean checkout, run the following from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm exec tsc --noEmit
pnpm lint
pnpm build
node scripts/design-inventory.mjs > design-inventory.json
pnpm start
```

Open [Transactions](http://localhost:3000/transactions). Use `pnpm dev` instead of the production build and start steps for development. The generated inventory is a local report. No model key is needed. The font loader in [layout.tsx](../../src/app/layout.tsx) requests Geist and Geist Mono during a clean build.

- Frozen install, TypeScript and production build passed. ESLint reported one pre-existing unused XIcon in support-page-client.tsx. The local parent directory had another lockfile, causing a Next.js root inference warning.
- pnpm 11 attempted to rewrite the workspace build policy. The original settings were restored. pnpm 10 warned about a skipped msw build script. No extra dependency scripts were approved.
- The app builds 12 dashboard pages, two auth pages and a root redirect to Dashboard. Retain [the original MIT notice](../../LICENSE) and distinguish upstream UI from later custom work.

## Code inventory

Next.js 16.2.3, React 19.2.4, Tailwind 4, Base UI and Lucide. [components.json](../../components.json) selects shadcn base-nova, neutral and CSS variables. No shadcn reinitialisation is needed.

[Run the inventory](../../scripts/design-inventory.mjs) after changes to compare per-file counts.

| Source signal | Baseline | What to inspect |
| --- | ---: | --- |
| Shared UI modules | 28 | 23 have direct imports outside the UI folder. Indirect imports also matter. |
| TSX files outside the UI folder | 85 | 58 import at least one shared module directly. Files include layouts and route wrappers. |
| Most frequently imported modules | Card 33, Button 27, Input 11, Badge 11 | Use these for early theme regression checks. |
| Root / dark variables | 32 / 31 | Radius is inherited. Both themes expose the same 31 colour roles. |
| Explicit Tailwind palette references | 320 across 36 files | Review recent transactions, navigation and money movement before changing colours. |
| Hex strings | 27 across 4 files | Most are in Health Score and the globe demo. Review chart and illustration colours separately. |
| Explicit pixel font sizes | 60 across 21 files | Start with the 10px transaction category badge and navigation labels. |
| Explicit pixel margin, padding or gap utilities | 2 in 1 file | Inspect support. Review component density separately. |
| Native control JSX elements | 17 across 13 files | Check accessible names, selection state and keyboard behaviour before extracting patterns. |

Counts use TypeScript syntax for imports and native JSX controls, plus text matching for selected utilities, hex strings and CSS declarations. They exclude shared UI internals from consumer counts. A source occurrence may be repeated at runtime, inactive or intentional. These counts cannot establish adoption or compliance percentages.

## What each screen actually supports

| Screen | Existing behaviour | Constraint for future generation |
| --- | --- | --- |
| [Transactions](../../src/components/transactions/transactions-page-client.tsx) | 25 seeded records. Search merchant, ID or category. Combine category, status and income/expense. Summary and rows share filtered data. | Reuse existing controls. No date or amount range filter exists. Amounts are signed. |
| [Dashboard](../../src/components/dashboard/recent-transactions.tsx) | Recent Transactions uses a separate list with category, date and amount. | Its record type lacks status. Ask for the intended screen or an explicit data change. |
| [Accounts](../../src/components/accounts/accounts-page-client.tsx) | Account cards and account type filters. | The full transaction model has no account ID. Do not infer account ownership. |
| [Cards](../../src/components/cards/cards-page-client.tsx) | Card selection and controls. | No dedicated card activity route. Optional card suffixes are insufficient as unique identifiers. |
| [Transfers](../../src/components/transfers/transfer-list.tsx) | Transfer history includes scheduled transfers. | Share badge styling with Transactions but keep valid status values domain-specific. |

See [the fixture types](../../src/data/seed.ts). The two account and card histories in the fictional walkthrough would need new data relationships and views. For an initial demo, use the existing dashboard and transaction list.

## Verified behaviour and priorities

Local Chromium checks covered the five routes above at 375, 768 and 1440px. All 15 loads returned HTTP 200. Transactions was also exercised in dark mode. No full accessibility or cross-browser conformance claim is implied.

| Priority | Reproduction and observation | Acceptance criterion |
| --- | --- | --- |
| P0 | On Transactions both dropdowns display “all”. Both comboboxes and all 26 selection checkboxes have empty accessible names in the initial state. | Display All categories and All statuses. Give each control a stable accessible name, including row and select-all controls. |
| P0 | At 768px the page expands to 855px. Also reproduced at 800, 820 and 854px. A temporary min-width of zero on the sidebar inset removed document overflow in these checks. | Test a scoped min-w-0 on [SidebarInset](../../src/app/(dashboard)/layout.tsx). Keep wide content scrollable within the table. Verify all five routes after applying it. |
| P0 | Select Spotify, search Slack, then export. The downloaded CSV contains the hidden Spotify row. | Decide whether selection persists. If it does, display the hidden selection count and clearly identify the export scope. |
| P1 | [Table](../../src/components/transactions/transaction-table.tsx) hides status below 1024px and date below 768px. Expanded details omit both. Row click expands, but the row has no keyboard expansion control. | Expose status and date in compact details and provide a named keyboard-operable toggle with expanded state. |
| P1 | The row overflow action only stops event propagation. View Receipt and the dashboard See All button have no defined destination in these components. | Implement or remove inactive controls before including them in a task. |
| P1 | Status badges are duplicated across Transfers and Transactions. Completed uses the default badge tied to primary. Pending and financial direction use explicit palette classes. | Separate brand actions, transaction status and money direction. A brand change should not silently recolour Completed. |

## C0.2 handoff

1. Extend [globals.css](../../src/app/globals.css) with light and dark semantic roles for action, income, expense, completed, pending and failed. Preserve the current theme for comparison. Test foreground and surface pairs for contrast.
2. Start with Badge, Button, Input, Select and Table. Consolidate the duplicate badge mapping and compare the native filter groups on Accounts and Transactions. Specify focus, selected and empty states before adding a new component.
3. Recheck the existing search flow. Slack returns one row, an unknown merchant shows the empty state and clearing restores 25. Pending returns two records. Expense plus Pending still returns two. Verify summaries update immediately and switching themes preserves the controls.

## First proposed live task

> On Transactions, show pending expenses over $100. Keep search and the other filters available.

Reuse Status and Expense. Add only the missing amount condition. Interpret “over” as strictly greater than and compare the absolute expense value in USD. In the current fixture, Pending expenses include Notion at $10 and Delta Airlines at $389. Only Delta should remain. Expect Count 1, Total Out $389, Total In $0 and Largest $389. Clearing the amount condition restores both pending expenses.

For “Add a status filter to recent activity”, ask which view the visitor means. On Transactions, point to the existing status control. On the dashboard, explain the missing data dependency. Both outcomes test whether the agent understands existing product constraints.
