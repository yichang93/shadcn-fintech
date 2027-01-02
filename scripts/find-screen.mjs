import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

export function findScreen(folder, flow, screen, state, id) {
  if (![flow, screen, state].every((value) => value?.trim()))
    return { action: "clarify", reason: "Specify flow, screen and state." }
  const matches = []
  for (const file of readdirSync(folder, { withFileTypes: true })) {
    if (!file.isFile() || !/^uikb-[a-f0-9-]{36}\.json$/.test(file.name)) continue
    const item = JSON.parse(readFileSync(join(folder, file.name), "utf8"))
    if (item.schemaVersion !== 1 || file.name !== "uikb-" + item.id + ".json" || !item.tree)
      continue
    if (
      item.flow !== flow ||
      item.screen !== screen ||
      item.state !== state ||
      (id && item.id !== id)
    )
      continue
    const { capturedAt, viewport, source, brand, darkClass } = item
    matches.push({ id: item.id, capturedAt, viewport, source, brand, darkClass, file: file.name })
  }
  if (matches.length !== 1)
    return {
      action: "clarify",
      reason: matches.length
        ? "Choose a capture ID."
        : "No exact match. Confirm the labels or capture this state.",
      matches,
    }
  return { action: "inspect", reference: matches[0] }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [flow, screen, state, id] = process.argv.slice(2)
  console.log(JSON.stringify(findScreen(".uikb", flow, screen, state, id), null, 2))
}
