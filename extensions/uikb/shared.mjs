import { pngData } from "./image.mjs"
import { authenticate } from "./session.mjs"
export function connect(project, key, email, password, remember = false) {
  return openLibrary({ project, key, email, password, remember })
}
export function restore() {
  return openLibrary()
}
async function openLibrary(credentials) {
  const auth = await authenticate(credentials)
  if (!auth) return null
  const { project, email, uid, id, request, logout } = auth
  const records = "/rest/v1/uikb_captures"
  const objects = "/storage/v1/object/"
  const bucket = "uikb-private/"
  return {
    project,
    email,
    sessionId: id,
    logout,
    async list() {
      const all = []
      for (;;) {
        const page = await (
          await request(
            records +
              "?select=id,flow,screen,state,viewport,captured_at&order=captured_at.desc,id.desc&limit=100&offset=" +
              all.length
          )
        ).json()
        if (!page.length) return all
        all.push(...page.map((row) => ({ ...row, capturedAt: row.captured_at })))
      }
    },
    async share(item) {
      const { id, capturedAt, flow, screen, state, viewport, png, ...record } = item
      if (!png.startsWith("data:image/png;base64,")) throw Error("Expected a PNG.")
      const path = uid + "/" + id + ".png"
      const image = await (await fetch(png)).blob()
      await request(objects + bucket + path, "POST", image)
      try {
        await request(records, "POST", {
          id,
          captured_at: capturedAt,
          flow,
          screen,
          state,
          viewport,
          record,
        })
      } catch (error) {
        await request(objects + bucket.slice(0, -1), "DELETE", { prefixes: [path] }).catch(() => {})
        throw error
      }
    },
    async load(id) {
      const [row] = await (await request(records + "?id=eq." + encodeURIComponent(id))).json()
      if (!row) throw Error("This version is unavailable.")
      const file = await (
        await request(objects + "authenticated/" + bucket + row.author + "/" + id + ".png")
      ).blob()
      if (file.type !== "image/png") throw Error("Unexpected image type.")
      if (row.record.schemaVersion === 2) {
        const pending = [row.record.tree]
        let count = 0
        while (pending.length) {
          const node = pending.pop()
          if (!node?.tag) throw Error("Saved hierarchy contains an invalid node.")
          count++
          if (node.children) pending.push(...node.children)
        }
        if (count !== row.record.nodeCount)
          throw Error("Saved hierarchy does not match the expected node count.")
        const image = await createImageBitmap(file)
        const { width, height } = row.record.page
        const matches = image.width === width && image.height === height
        image.close()
        if (!matches) throw Error("PNG dimensions do not match the stored page.")
      }
      const png = await pngData(file)
      return {
        ...row.record,
        id,
        flow: row.flow,
        screen: row.screen,
        state: row.state,
        viewport: row.viewport,
        capturedAt: row.captured_at,
        png,
      }
    },
  }
}
