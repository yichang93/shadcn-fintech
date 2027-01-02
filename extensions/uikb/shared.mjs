import { pngData } from "./image.mjs"
// Talk only to the hosted project named by the user. Credentials live in this tab.
export async function connect(project, key, email, password) {
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(project) || !/^sb_publishable_[\w-]+$/.test(key))
    throw Error("Use a hosted Supabase URL and sb_publishable_ key.")
  let token
  async function request(path, method = "GET", data) {
    const headers = { apikey: key }
    if (token) headers.Authorization = "Bearer " + token
    const file = data instanceof Blob
    if (data) headers["Content-Type"] = file ? "image/png" : "application/json"
    const res = await fetch(project + path, {
      method,
      headers,
      redirect: "error",
      cache: "no-store",
      body: file ? data : JSON.stringify(data),
    })
    if (!res.ok)
      throw Error(
        res.status === 401
          ? "Sign in again."
          : res.status === 409
            ? "This version already exists."
            : `Supabase request failed (${res.status}). Check access and project setup.`
      )
    return res
  }
  const auth = await (
    await request("/auth/v1/token?grant_type=password", "POST", { email, password })
  ).json()
  token = auth.access_token
  const uid = auth.user.id
  const member = await (
    await request("/rest/v1/uikb_members?select=user_id&user_id=eq." + uid)
  ).json()
  if (!member.length) throw Error("This account is not a UIKB member.")
  const records = "/rest/v1/uikb_captures"
  const objects = "/storage/v1/object/"
  const bucket = "uikb-private/"
  return {
    project,
    email,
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
    async logout() {
      await request("/auth/v1/logout?scope=local", "POST")
    },
  }
}
