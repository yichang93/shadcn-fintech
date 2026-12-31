import type { Meta, StoryObj } from "@storybook/nextjs-vite"
import { DownloadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

const meta = {
  title: "Components/Button",
  component: Button,
  args: { children: "Send transfer", variant: "default", size: "default", disabled: false },
  argTypes: {
    variant: {
      control: "select",
      options: ["default", "outline", "secondary", "ghost", "destructive", "link"],
    },
    size: {
      control: "select",
      options: ["xs", "sm", "default", "lg", "icon-xs", "icon-sm", "icon", "icon-lg"],
    },
  },
} satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>

export const Primary: Story = {}
export const Secondary: Story = { args: { variant: "outline", children: "Cancel" } }
export const Destructive: Story = { args: { variant: "destructive", children: "Remove account" } }
export const Disabled: Story = { args: { disabled: true } }
export const IconOnly: Story = {
  args: {
    size: "icon",
    variant: "ghost",
    "aria-label": "Download statement",
    children: <DownloadIcon />,
  },
}
