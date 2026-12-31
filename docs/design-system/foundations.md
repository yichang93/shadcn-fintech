# Cyan foundations · C0.2

Run the app and open `/foundations` from the sidebar. The header switches between Cyan and Original. The adjacent control switches light and dark independently. The brand preference persists locally when storage is available. Original restores the upstream palette while keeping the current components and layout. For an exact baseline use the C0.1 branch.

## Token decisions

[brand.css](../../src/app/brand.css) extends the shadcn variables in [globals.css](../../src/app/globals.css). Tailwind v4 supplies the primitives. Use component or semantic roles in generated UI so the same markup can be reviewed under both themes.

| Intent | Implementation | Rule |
| --- | --- | --- |
| Brand | cyan.300 → --brand → --action → --button-fill | Pair with --button-label (slate.950). Use the default Button for the main action. Hover uses cyan.200 and press uses cyan.400. |
| Emphasis | text-primary | Use cyan.800 for light surfaces and cyan.300 for dark surfaces. Avoid white text on the brand fill. |
| Selection | bg-filter-selected text-filter-label | Set aria-pressed on each type option. Use the softer accent surface and a checked checkbox for selected rows. |
| Money | text-income, text-expense | Retain the sign or a direction label. An outgoing payment can be completed successfully. |
| State | StatusBadge | Completed uses emerald, pending and scheduled use amber, failed uses rose. Always include the status word. |
| Data | --series-main, --series-comparison | Use a solid line for the current period and a dashed comparison line. Keep labels in the legend. Use chart-1 through chart-5 for categorical series. |

Geist Sans uses 24px semibold for page titles, 16px semibold for section titles, 14px for body copy and 12px for supporting labels. Use tabular figures for amounts and Geist Mono for identifiers. Sizes assume a 16px root. Use the existing 4px spacing scale, with 8px between related controls, 16px between cards and 24px between sections. The Cyan radius base is 0.75rem. Use rounded-lg on inputs and rounded-xl on cards.

## Interaction contract

- Reuse Input for search, Select for category and status, and the pressed button group for mutually exclusive types. Accounts uses wrapping options for longer names. Transactions keeps three short options together.
- Give controls stable accessible names. Show the scope in the unset value, such as “All statuses”. Apply changes immediately and keep other filters intact. Show keyboard focus on the active control.
- Keep filters available when results are empty. On Foundations, Reset clears both criteria and stays disabled until a criterion changes.
- Keep the existing table, summary order and breakpoint rules when extending Transactions. For known limitations including export selection and compact row details, see the [audit](baseline.md).

## Review checks

1. On Foundations, search for Delta and choose Completed. Verify the empty state and reset to three rows.
2. On Transactions, start at 25 rows. Search Slack for one result, then an unknown merchant for zero. Clear search and choose Pending, then Expense. Both steps should show Notion and Delta Airlines, with total out $399 and largest $389.
3. Change the brand and colour mode with filters active. Confirm both rows remain. Reload to check the brand preference.
4. Check Foundations, Transactions, Accounts, Cards, Transfers and Dashboard at 375, 768 and 1440px. Check document width separately from local table scrolling.

The first migration covers shared controls, the transaction flow, transfer statuses, account summaries and filters, and two dashboard charts. Other product-specific colours remain in the template. The inventory in C0.1 describes the original source.
