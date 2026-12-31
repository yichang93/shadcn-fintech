// Run with node scripts/design-inventory.mjs. Counts are source signals, not rendered UI.
import { readFileSync, readdirSync } from "node:fs"
import { join, relative, resolve, sep } from "node:path"
import { fileURLToPath } from "node:url"
import ts from "typescript"

const root = fileURLToPath(new URL("../src/", import.meta.url))
const read = (file) => readFileSync(join(root, file), "utf8")
const files = readdirSync(root, { recursive: true })
  .filter((f) => f.endsWith(".tsx"))
  .map((f) => f.split(sep).join("/"))
  .sort()
const ui = "components/ui/"
const library = new Map(
  files
    .filter((f) => f.startsWith(ui))
    .map((f) => [f.slice(ui.length, -4), []]),
)
const tokens = read("app/globals.css")
function variables(selector) {
  const block = tokens.split(selector + " {")[1].split("}")[0]
  return [...block.matchAll(/^\s*--([\w-]+):/gm)].map((match) => match[1])
}
const light = variables(":root"),
  dark = variables(".dark")
const consumers = {}
for (const file of files.filter((f) => !f.startsWith(ui))) {
  const code = read(file)
  const ast = ts.createSourceFile(
    file,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  )
  const counts = {
    imports: [],
    nativeControls: 0,
    paletteUtilities: 0,
    hex: 0,
    pxText: 0,
    pxSpacing: 0,
  }
  const count = (regex) => (code.match(regex) || []).length
  counts.paletteUtilities = count(
    /\b(?:text|bg|border|ring|fill|stroke|from|via|to)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/g,
  )
  counts.hex = count(/#(?:[a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})\b/gi)
  counts.pxText = count(/\btext-\[\d+(?:\.\d+)?px\]/g)
  counts.pxSpacing = count(
    /\b(?:[mp][xytrbl]?|gap(?:-[xy])?)-\[\d+(?:\.\d+)?px\]/g,
  )
  function visit(node) {
    if (ts.isImportDeclaration(node)) {
      const source = node.moduleSpecifier.text
      const ref = source.startsWith(".")
        ? relative(root, resolve(root, file, "..", source))
            .split(sep)
            .join("/")
        : source.replace(/^@\//, "")
      if (ref.startsWith(ui)) {
        const id = ref.slice(ui.length)
        if (library.has(id) && !counts.imports.includes(id)) {
          counts.imports.push(id)
          library.get(id).push(file)
        }
      }
    }
    if (
      (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) &&
      ["button", "input", "select", "textarea"].includes(node.tagName.getText())
    )
      counts.nativeControls++
    ts.forEachChild(node, visit)
  }
  visit(ast)
  consumers[file] = counts
}
const totals = {}
for (const k of [
  "nativeControls",
  "paletteUtilities",
  "hex",
  "pxText",
  "pxSpacing",
]) {
  const values = Object.values(consumers).map((row) => row[k])
  totals[k] = {
    occurrences: values.reduce((a, b) => a + b, 0),
    files: values.filter(Boolean).length,
  }
}
console.log(
  JSON.stringify(
    {
      routes: files.filter((f) => f.endsWith("/page.tsx")),
      rootVariables: light,
      darkVariables: dark,
      rootOnly: light.filter((v) => !dark.includes(v)),
      darkOnly: dark.filter((v) => !light.includes(v)),
      totals,
      library: Object.fromEntries(library),
      consumers,
    },
    null,
    2,
  ),
)
