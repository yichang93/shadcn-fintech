import { lookup } from "../extensions/uikb/references.mjs"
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
    if (
      ![1, 2].includes(item.schemaVersion) ||
      file.name !== "uikb-" + item.id + ".json" ||
      !item.tree
    )
      continue
    const { capturedAt, viewport, source, brand, darkClass } = item
    matches.push({
      flow: item.flow,
      screen: item.screen,
      state: item.state,
      id: item.id,
      capturedAt,
      viewport,
      source,
      brand,
      darkClass,
      file: file.name,
    })
  }
  return lookup(matches, { flow, screen, state }, id)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [flow, screen, state, id] = process.argv.slice(2)
  console.log(JSON.stringify(findScreen(".uikb", flow, screen, state, id), null, 2))
}
