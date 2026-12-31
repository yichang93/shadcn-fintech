import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { StatusBadge } from "@/components/status-badge"

const meta = {
  title: "Finance/StatusBadge",
  component: StatusBadge,
  argTypes: {
    status: { control: "select", options: ["completed", "pending", "scheduled", "failed"] },
  },
} satisfies Meta<typeof StatusBadge>
export default meta
type Story = StoryObj<typeof meta>
export const Completed: Story = { args: { status: "completed" } }
export const Pending: Story = { args: { status: "pending" } }
export const Scheduled: Story = { args: { status: "scheduled" } }
export const Failed: Story = { args: { status: "failed" } }
