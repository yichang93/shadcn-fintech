import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { useArgs } from "storybook/preview-api"
import { expect, fn, within } from "storybook/test"
import { TransactionFilters } from "@/components/transactions/transaction-filters"
import { TransactionsPageClient } from "@/components/transactions/transactions-page-client"

const meta = {
  title: "Finance/TransactionFilters",
  component: TransactionFilters,
  args: {
    search: "",
    categoryFilter: "all",
    statusFilter: "all",
    typeFilter: "all",
    categories: ["Productivity", "Travel"],
    setSearch: fn(),
    setCategoryFilter: fn(),
    setStatusFilter: fn(),
    setTypeFilter: fn(),
  },
  argTypes: {
    statusFilter: { control: "select", options: ["all", "pending", "completed", "failed"] },
    categoryFilter: { control: "select", options: ["all", "Productivity", "Travel"] },
    typeFilter: { control: "radio", options: ["all", "income", "expense"] },
  },
  render: function Controlled(args) {
    const [, updateArgs] = useArgs()
    return (
      <TransactionFilters
        {...args}
        setSearch={(search) => updateArgs({ search })}
        setCategoryFilter={(categoryFilter) => updateArgs({ categoryFilter })}
        setStatusFilter={(statusFilter) => updateArgs({ statusFilter })}
        setTypeFilter={(typeFilter) => updateArgs({ typeFilter })}
      />
    )
  },
} satisfies Meta<typeof TransactionFilters>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const PendingExpenses: Story = { args: { statusFilter: "pending", typeFilter: "expense" } }

/** The production page owns filter state. Picking Pending and Expense leaves two rows. Searching Delta narrows the result without changing those filters. */
export const InContext: Story = {
  parameters: { controls: { disable: true } },
  render: () => <TransactionsPageClient />,
  play: async ({ canvas, canvasElement, userEvent }) => {
    const body = within(canvasElement.ownerDocument.body)
    const status = canvas.getByRole("combobox", { name: "Status" })
    await userEvent.click(status)
    await userEvent.click(await body.findByRole("option", { name: "Pending" }))
    const expense = canvas.getByRole("button", { name: /expense/i })
    await userEvent.click(expense)
    await expect(canvas.getByText("$399.00")).toBeVisible()
    await expect(canvas.getByText("Notion")).toBeVisible()
    const search = canvas.getByRole("textbox", { name: "Search transactions" })
    await userEvent.type(search, "Delta")
    await expect(canvas.queryByText("Notion")).toBeNull()
    await expect(canvas.getByText("Delta Airlines")).toBeVisible()
    await expect(status).toHaveTextContent("Pending")
    await expect(expense).toHaveAttribute("aria-pressed", "true")
    await userEvent.clear(search)
    await expect(canvas.getByText("Notion")).toBeVisible()
  },
}
