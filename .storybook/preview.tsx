import type { Preview } from "@storybook/nextjs-vite"
import { useLayoutEffect, type ReactNode } from "react"
import "@fontsource-variable/geist"
import "@fontsource-variable/geist-mono"
import "../src/app/globals.css"
import "./preview.css"

function Theme({ brand, mode, children }: { brand: string; mode: string; children: ReactNode }) {
  // Base UI renders menus in a portal outside the canvas.
  useLayoutEffect(() => {
    const root = document.documentElement
    root.dataset.brand = brand
    root.classList.toggle("dark", mode === "dark")
    root.style.colorScheme = mode
  }, [brand, mode])
  return <div className="bg-background p-6 font-sans text-foreground">{children}</div>
}

const preview: Preview = {
  tags: ["autodocs"],
  globalTypes: {
    brand: {
      toolbar: {
        icon: "paintbrush",
        dynamicTitle: true,
        items: [
          { value: "cyan", title: "Cyan" },
          { value: "original", title: "Original" },
        ],
      },
    },
    mode: {
      toolbar: {
        icon: "contrast",
        dynamicTitle: true,
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
      },
    },
  },
  initialGlobals: { brand: "cyan", mode: "light" },
  parameters: { layout: "fullscreen", backgrounds: { disable: true } },
  decorators: [
    (Story, { globals }) => (
      <Theme brand={globals.brand} mode={globals.mode}>
        <Story />
      </Theme>
    ),
  ],
}
export default preview
