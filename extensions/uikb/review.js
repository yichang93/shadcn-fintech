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
  const items = await tx("readonly", (index) => index.getAll())
  const search = $("find").value.toLowerCase().trim()
  $("list").replaceChildren()
  for (const item of items.sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))) {
    if (!describe(item).toLowerCase().includes(search)) continue
    const button = document.createElement("button")
    button.textContent = describe(item)
    const detail = document.createElement("small")
    detail.textContent = item.viewport.width + " px · " + stamp(item)
    button.append(detail)
    button.setAttribute("aria-current", String(item.id === current?.id))
    button.onclick = guard(async () => {
      if (draft && !confirm("Discard this unsaved capture?")) return
      const saved = await tx("readonly", (_, store) => store.get(item.id))
      if (!saved) throw Error("This reference was deleted. Refresh the library.")
      show(saved, false)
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
          const { width, height } = current.viewport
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
function show(item, isDraft) {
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
    item.nodeCount + " nodes",
    item.opaqueContent ? "Some content is opaque" : "",
  ]
    .filter(Boolean)
    .join(" · ")
  $("shot").src = item.png
  $("filter").value = ""
  renderTree()
  message(
    draft
      ? "Unsaved preview. Review the screen and give it a flow, page and state."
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
})()
