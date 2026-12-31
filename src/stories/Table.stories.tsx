import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { StatusBadge } from "@/components/status-badge"

const meta = {
  title: "Components/Table",
  component: Table,
  args: { "aria-label": "Transactions" },
} satisfies Meta<typeof Table>
export default meta
type Story = StoryObj<typeof meta>
export const Transactions: Story = {
  render: (args) => (
    <Table {...args}>
      <TableHeader>
        <TableRow>
          <TableHead>Merchant</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Stripe payout</TableCell>
          <TableCell>
            <StatusBadge status="completed" />
          </TableCell>
          <TableCell className="text-right tabular-nums text-income">+$1,200.00</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Delta Airlines</TableCell>
          <TableCell>
            <StatusBadge status="pending" />
          </TableCell>
          <TableCell className="text-right tabular-nums text-expense">−$389.00</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}
export const Empty: Story = {
  render: (args) => (
    <Table {...args}>
      <TableHeader>
        <TableRow>
          <TableHead>Merchant</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell colSpan={3} className="h-24 text-center text-muted-foreground">
            No matching transactions. Try another merchant or clear a filter.
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}
