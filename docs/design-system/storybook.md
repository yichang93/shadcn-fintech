# Storybook component library · C0.3

Use Node 22.13+ or 24 and pnpm 10 from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm storybook
```

Open [Storybook](http://127.0.0.1:6006). Start with [Finance → TransactionFilters → In Context](http://127.0.0.1:6006/?path=/story/finance-transactionfilters--in-context). The story runs against the app's Transactions page and seed data. It selects Pending and Expense, searches for Delta and clears the search. Expect two rows totalling $399 at the end. Change the toolbar between Cyan and Original, then Light and Dark. The app and Storybook share [the same tokens](foundations.md).

## What to reuse

| Need | Component ID for MCP | Starting example |
| --- | --- | --- |
| Commit an action | components-button | Primary, Icon Only |
| Search or validate free text | components-input | Search, Invalid Amount |
| Pick one fixed value | components-select | Choose Pending |
| Label a category | components-badge | Category |
| Compare rows | components-table | Transactions, Empty |
| Show a financial state | finance-statusbadge | Pending, Scheduled |
| Modify existing filters | finance-transactionfilters | Pending Expenses, In Context |

## Agent workflow

Connect an MCP client to the local HTTP endpoint `http://127.0.0.1:6006/mcp` while Storybook is running. Client settings stay outside this repository.

1. Call `docs-list` with `{"withStoryIds":true}` to find candidates.
2. Call `docs-show` with `{"id":"finance-transactionfilters"}` to read guidance, props and examples. Check the existing page before choosing a new component.
3. Call `docs-show-story` with `{"storyId":"components-select--status"}` for a focused composition example. Keep lowercase values in state and display readable labels.
4. Reuse app imports. Keep Storybook helpers like `useArgs` and mock functions in stories. Follow the page's existing state ownership, semantic tokens and responsive behaviour.

Try asking “On Transactions, show only pending expenses. What UI needs to change?” The answer should identify the two existing controls and explain how to combine them. An additional amount threshold would require new behaviour. See the [baseline task](baseline.md).

## Keep the reference current

Edit the component's JSDoc for usage decisions and [CSF stories](../../src/stories) for examples. Add a play function for interaction rules. Open Search, Choose Pending and In Context in Canvas to run their play functions. Recheck empty, disabled and keyboard states in both modes.

```sh
pnpm build-storybook
pnpm check-storybook
```

The build writes the component index to `storybook-static/manifests/components.json`. Keep the referenced service files with it. The check verifies the seven initial entries, guidance, source paths, selected props and snippets. Native input and table attributes are inherited and may be hidden by docgen. Extend the check when adding required components. Browser interaction tests run separately. The static output contains documentation and examples. The MCP endpoint runs on the development server.

## C0.4 · Design decisions

Start with [Design decisions](http://127.0.0.1:6006/?path=/docs/guidelines-design-decisions--docs) and [Compare](http://127.0.0.1:6006/?path=/story/guidelines-decision-examples--compare) in Storybook. MCP clients can call `docs-show` with `{"id":"guidelines-design-decisions--docs"}`. The [MDX source](../../src/stories/guidelines/Guidelines.mdx) is the same guidance available offline.

Compare runs five predefined cases against [structured rules](../../src/stories/guidelines/decisions.mjs). The two supported intents are pending expenses and pending expenses over $100. A caller supplies the confirmed route, intent and any conflict with instant filtering. Free-text interpretation and live model calls are outside this example. Only Reuse and Extend show a filter preview. The simplified table and amount field are Storybook examples. The application is unchanged.

Run `pnpm check-decisions` to check the rules and money boundaries without building. After `pnpm build-storybook`, run `pnpm check-storybook` to check the component and docs manifests. Open Verify Threshold in Canvas to exercise the preview with actual fixture data.
