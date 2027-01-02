import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const base = new URL("../storybook-static/", import.meta.url)
const manifest = new URL("manifests/components.json", base)
const read = (url) => JSON.parse(readFileSync(url, "utf8"))
const { components } = read(manifest)
const { entries } = read(new URL("index.json", base))

// Storybook 11 stores the props and examples in separate service documents.
function resolve(ref) {
  const url = new URL(ref.$ref, manifest)
  const keys = url.hash.slice(2).split("/")
  url.hash = ""
  return keys.reduce((obj, key) => obj[key], read(url))
}

const required = {
  "components-button": ["variant", "size"],
  "components-input": [],
  "components-badge": ["variant"],
  "components-select": ["onValueChange"],
  "components-table": [],
  "finance-statusbadge": ["status"],
  "finance-transactionfilters": ["search", "categoryFilter", "statusFilter", "typeFilter"],
}
let count = 0
for (const [id, props] of Object.entries(required)) {
  const entry = components[id]
  assert(entry?.description?.trim(), `Missing guidance for ${id}`)
  const meta = resolve(entry.docgen).reactComponentMeta
  assert(meta.filePath.startsWith("src/components/"), `Expected an app component for ${id}`)
  // Native input and table attributes are inherited and hidden by docgen.
  for (const prop of props) assert(meta.props[prop], `Missing ${id} prop ${prop}`)
  const examples = resolve(entry.stories)
  assert(examples.import.includes("@/components/"), `Missing source import for ${id}`)
  const stories = Object.values(entries).filter(
    (s) => s.type === "story" && s.id.startsWith(id + "--")
  )
  assert(stories.length, `No stories for ${id}`)
  for (const story of stories) {
    assert(examples.stories[story.id]?.snippet?.trim(), `Missing example for ${story.id}`)
    count++
  }
}
console.log(
  `Verified guidance and imports for ${Object.keys(required).length} components and ${count} story snippets.`
)

const guidance = read(new URL("manifests/docs.json", base)).docs[
  "guidelines-design-decisions--docs"
]
assert(guidance, "Missing decision guidelines")
const { content } = resolve(guidance.mdx)
for (const id of Object.keys(required)) {
  assert(content.includes(id), `Missing component guidance for ${id}`)
}
for (const action of ["Clarify", "Blocked", "Reuse", "Extend"]) {
  assert(content.includes(`**${action}**`), `Missing decision rule for ${action}`)
}
assert(entries["guidelines-decision-examples--compare"], "Missing interactive examples")
console.log("Verified decision guidelines and examples in the Storybook build.")
