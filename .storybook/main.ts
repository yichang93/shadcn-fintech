import type { StorybookConfig } from "@storybook/nextjs-vite"

const config: StorybookConfig = {
  framework: "@storybook/nextjs-vite",
  stories: ["../src/stories/guidelines/*.mdx", "../src/stories/**/*.stories.tsx"],
  addons: ["@storybook/addon-docs", "@storybook/addon-mcp"],
  features: { componentsManifest: true },
}

export default config
