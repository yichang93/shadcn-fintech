import { suggestLabels, identity, newest, rank } from "./references.mjs"
import { watchSession } from "./session.mjs"
import { connect, restore } from "./shared.mjs"
let client,
  shared = false,
  remote = false,
  cache = [],
  generation = 0
const $ = (id) => document.getElementById(id)
const message = (text) => ($("message").textContent = text)
const database = new Promise((resolve, reject) => {
  const open = indexedDB.open("uikb", 1)
  open.onupgradeneeded = () => {
    for (const name of ["index", "captures"]) open.result.createObjectStore(name, { keyPath: "id" })
  }
  open.onsuccess = () => resolve(open.result)
  open.onerror = () => reject(open.error)
})
async function tx(mode, work) {
  const db = await database
  return new Promise((resolve, reject) => {
    const t = db.transaction(["index", "captures"], mode)
    const request = work(t.objectStore("index"), t.objectStore("captures"))
    t.oncomplete = () => resolve(request?.result)
    t.onabort = () => reject(t.error)
  })
}
let current,
  draft = false
function describe(item) {
  return [item.flow, item.screen, item.state].join(" / ")
}
function stamp(item) {
  return new Date(item.capturedAt).toLocaleString()
}
function guard(fn) {
  return async () => {
    try {
      await fn()
    } catch (error) {
      message("Could not complete this action. " + error.message)
    }
  }
}
async function refresh() {
  const seq = ++generation
  const items = shared ? cache : await tx("readonly", (index) => index.getAll())
  if (seq !== generation) return
  $("local").setAttribute("aria-current", String(!shared))
  $("team").setAttribute("aria-current", String(shared))
  const search = $("find").value.toLowerCase().trim()
  $("list").replaceChildren()
  const latest = new Set()
  const options = [...items]
    .sort(newest)
    .map((item) => {
      const key = identity(item),
        older = latest.has(key)
      latest.add(key)
      return { ...item, older }
    })
    .filter((item) => !item.older || $("versions").checked)
  const direct = options.filter(
    (x) =>
      describe(x).toLowerCase().includes(search) ||
      [x.flow, x.screen, x.state].join(" ").toLowerCase().includes(search)
  )
  const related = direct.length === 0 && search
  const results = related ? rank(search, options).slice(0, 5) : direct
  if (related && results.length) $("list").textContent = "Related screens · confirm before opening"
  for (const item of results) {
    const button = document.createElement("button")
    button.textContent = describe(item)
    const detail = document.createElement("small")
    detail.textContent =
      (item.older ? "Earlier · " : "Latest · ") + item.viewport.width + " px · " + stamp(item)
    button.append(detail)
    button.setAttribute("aria-current", String(item.id === current?.id))
    button.onclick = guard(async () => {
      if (related && !confirm("Use this suggested screen? " + describe(item))) return
      if (draft && !confirm("Discard this unsaved capture?")) return
      const fromTeam = shared
      const saved = fromTeam
        ? await client.load(item.id)
        : await tx("readonly", (_, store) => store.get(item.id))
      if (seq !== generation) return
      if (!saved) throw Error("This reference was deleted. Refresh the library.")
      show(saved, false, fromTeam)
      await refresh()
    })
    $("list").append(button)
  }
  if (!$("list").childElementCount)
    $("list").textContent = items.length ? "No matching screens." : "No saved screens yet."
}

function renderTree() {
  $("nodes").replaceChildren()
  $("details").textContent = "Select a node to inspect its bounds and styles."
  $("box").hidden = true
  const query = $("filter").value.toLowerCase().trim()
  function visit(node, depth) {
    const name = [node.label, node.slot || node.tag, node.role, node.text, node.storybookHint]
      .filter(Boolean)
      .join(" · ")
    if ((name + " " + node.tag).toLowerCase().includes(query)) {
      const button = document.createElement("button")
      button.style.paddingLeft = 8 + Math.min(query ? 0 : depth, 12) * 7 + "px"
      button.textContent = name
      button.title = name
      button.onclick = () => {
        $("nodes").querySelector("[aria-current]")?.removeAttribute("aria-current")
        button.setAttribute("aria-current", "true")
        const info = { ...node }
        delete info.children
        $("details").textContent = JSON.stringify(info, null, 2)
        const box = $("box")
        box.hidden = !node.bounds
        if (node.bounds) {
          const [x, y, w, h] = node.bounds
          const { width, height } = current.page || current.viewport
          Object.assign(box.style, {
            left: (100 * x) / width + "%",
            top: (100 * y) / height + "%",
            width: (100 * w) / width + "%",
            height: (100 * h) / height + "%",
          })
        }
      }
      $("nodes").append(button)
    }
    node.children?.forEach((child) => visit(child, depth + 1))
  }
  visit(current.tree, 0)
  if (!$("nodes").childElementCount) $("nodes").textContent = "No matching nodes."
}
function show(item, isDraft, fromTeam = false) {
  remote = fromTeam
  $("share").hidden = !client || remote
  $("delete").hidden = remote
  if (isDraft) for (const [key, value] of Object.entries(suggestLabels(item))) $(key).value = value
  current = item
  draft = isDraft
  $("editor").hidden = false
  $("labels").hidden = !draft
  $("exports").hidden = draft
  $("title").textContent = draft ? "Review capture" : describe(item)
  $("info").textContent = [
    item.source.origin + item.source.path,
    stamp(item),
    item.viewport.width + " × " + item.viewport.height,
    item.page ? "Full page · " + item.page.height + " px high" : "Viewport only",
    item.nodeCount + " nodes",
    remote && item.schemaVersion === 2 ? "PNG dimensions and node count verified" : "",
    item.opaqueContent ? "Some content is opaque" : "",
  ]
    .filter(Boolean)
    .join(" · ")
  $("shot").src = item.png
  $("filter").value = ""
  renderTree()
  message(
    draft
      ? "Unsaved preview. Check the suggested labels and the entire image before saving."
      : remote
        ? "Shared version · read only"
        : "Saved in this browser profile."
  )
}
function clear() {
  draft = false
  current = null
  $("editor").hidden = true
  $("shot").removeAttribute("src")
  $("nodes").replaceChildren()
  $("details").textContent = ""
  message("Open a demo screen and click the extension to capture it.")
}
$("labels").onsubmit = (event) => {
  event.preventDefault()
  guard(async () => {
    if (!draft) return
    const { id, capturedAt, viewport } = current
    const labels = { id, capturedAt, viewport }
    for (const key of ["flow", "screen", "state"]) {
      labels[key] = $(key).value.trim()
      if (!labels[key]) throw Error("Provide a flow, screen and state.")
    }
    const saved = { ...current, ...labels }
    await tx("readwrite", (index, store) => {
      index.put(labels)
      store.put(saved)
    })
    shared = false
    show(saved, false)
    await refresh()
  })()
}
$("find").oninput = guard(refresh)
$("filter").oninput = renderTree
$("discard").onclick = clear
$("delete").onclick = guard(async () => {
  if (!confirm("Delete this saved version from this browser?")) return
  await tx("readwrite", (index, store) => {
    index.delete(current.id)
    store.delete(current.id)
  })
  clear()
  await refresh()
})
function download(kind) {
  const { png, ...record } = current
  const a = document.createElement("a")
  const basename = "uikb-" + record.id
  a.download = basename + "." + kind
  a.href =
    kind === "png"
      ? png
      : URL.createObjectURL(
          new Blob([JSON.stringify({ ...record, image: basename + ".png" }, null, 2)], {
            type: "application/json",
          })
        )
  a.click()
  if (kind === "json") setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
$("json").onclick = () => download("json")
$("png").onclick = () => download("png")

guard(async () => {
  const id = location.hash.slice(1)
  const error = new URLSearchParams(location.search).get("error")
  history.replaceState(null, "", location.pathname)
  if (id) {
    const item = (await chrome.storage.session.get(id))[id]
    await chrome.storage.session.remove(id)
    if (!item) throw Error("Draft expired. Capture again.")
    show(item, true)
  } else message(error || "Choose a saved version or click the extension on a demo screen.")
  await refresh()
  const session = await restore()
  if (session) await attach(session, true)
})().finally(() => {
  $("login").querySelector("button").disabled = false
})

$("versions").onchange = guard(refresh)
$("local").onclick = guard(async () => {
  shared = false
  await refresh()
})
$("team").onclick = guard(async () => {
  shared = true
  await refresh()
})
$("refresh").onclick = guard(async () => {
  const service = client
  const items = await service.list()
  if (client !== service) return
  cache = items
  shared = true
  await refresh()
})
$("login").onsubmit = (event) => {
  event.preventDefault()
  guard(async () => {
    const project = $("project").value.trim().replace(/\/$/, ""),
      key = $("key").value.trim()
    const password = $("password").value
    $("password").value = ""
    const service = await connect(
      project,
      key,
      $("email").value.trim(),
      password,
      $("remember").checked
    )
    localStorage.setItem("uikb-project", project)
    localStorage.setItem("uikb-key", key)
    await attach(service, false)
  })()
}
async function attach(service, restored) {
  client = service
  $("account").textContent = service.project + " · " + service.email
  $("logout").hidden = $("sources").hidden = false
  $("setup").hidden = true
  $("share").hidden = remote
  const items = await service.list()
  if (client !== service) return
  cache = items
  shared = !draft
  if (!restored) message("Connected. Only versions you explicitly share will be uploaded.")
  await refresh()
}
$("project").value = localStorage.getItem("uikb-project") || ""
$("key").value = localStorage.getItem("uikb-key") || ""
async function disconnect() {
  client = null
  shared = false
  cache = []
  if (remote) clear()
  $("logout").hidden = $("sources").hidden = $("share").hidden = true
  $("setup").hidden = false
  $("account").textContent = "Local library"
  message("Disconnected from shared library.")
  await refresh()
}
watchSession((id) => {
  if (client && client.sessionId !== id) guard(disconnect)()
})
$("logout").onclick = guard(async () => {
  const old = client
  await disconnect()
  await old.logout()
})
$("share").onclick = guard(async () => {
  if (!client || remote || draft || !current) return
  if (
    !confirm(
      "Share the full screenshot, route and node tree with every UIKB member of " +
        client.project +
        "? Previous versions remain available."
    )
  )
    return
  const service = client,
    record = current
  $("share").disabled = true
  try {
    await service.share(record)
    const items = await service.list()
    if (service !== client) return
    cache = items
    shared = true
    await refresh()
    message("Shared " + describe(record) + ". Earlier versions are preserved.")
  } finally {
    $("share").disabled = false
  }
})
