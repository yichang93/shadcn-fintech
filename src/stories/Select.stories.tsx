import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { expect, within } from "storybook/test"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"

const meta = {
  title: "Components/Select",
  component: Select,
  args: {
    disabled: false,
    defaultValue: "all",
    items: { all: "All statuses", completed: "Completed", pending: "Pending", failed: "Failed" },
  },
  render: (args) => (
    <Select {...args}>
      <SelectTrigger aria-label="Status">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All statuses</SelectItem>
        <SelectItem value="completed">Completed</SelectItem>
        <SelectItem value="pending">Pending</SelectItem>
        <SelectItem value="failed">Failed</SelectItem>
      </SelectContent>
    </Select>
  ),
} satisfies Meta<typeof Select>
export default meta
type Story = StoryObj<typeof meta>
export const Status: Story = {}
export const Disabled: Story = { args: { disabled: true } }
/** The menu renders in a portal. Selecting an option updates the trigger immediately. */
export const ChoosePending: Story = {
  play: async ({ canvas, canvasElement, userEvent }) => {
    const trigger = canvas.getByRole("combobox", { name: "Status" })
    await userEvent.click(trigger)
    await userEvent.click(
      await within(canvasElement.ownerDocument.body).findByRole("option", { name: "Pending" })
    )
    await expect(trigger).toHaveTextContent("Pending")
  },
}
