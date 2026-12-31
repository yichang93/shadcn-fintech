import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect } from "storybook/test"
import { Input } from "@/components/ui/input"

const meta = {
  title: "Components/Input",
  component: Input,
  args: { className: "max-w-sm", disabled: false },
} satisfies Meta<typeof Input>
export default meta
type Story = StoryObj<typeof meta>

export const Search: Story = {
  args: {
    type: "search",
    "aria-label": "Search transactions",
    placeholder: "Search transactions…",
  },
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole("searchbox", { name: "Search transactions" })
    await userEvent.type(input, "Slack")
    await expect(input).toHaveValue("Slack")
    await userEvent.clear(input)
  },
}
export const Disabled: Story = {
  args: { "aria-label": "Currency", defaultValue: "USD", disabled: true },
}
export const InvalidAmount: Story = {
  render: (args) => (
    <div className="grid max-w-sm gap-2 text-sm">
      <label htmlFor="amount">Amount in USD</label>
      <Input
        {...args}
        id="amount"
        inputMode="decimal"
        defaultValue="-20"
        aria-invalid="true"
        aria-describedby="amount-error"
      />
      <p className="text-destructive" id="amount-error">
        Enter an amount greater than zero.
      </p>
    </div>
  ),
}
