import { pngData } from "./image.mjs"
import { snapshot } from "./snapshot.js"

// This runs in the extension's isolated world. Restore the page even if the worker disappears.
export async function scrollPage(command, y) {
  const root = document.documentElement
  if (command === "end") {
    window.__uikbRestore?.()
    return
  }
  if (command === "start") {
    if (window.__uikbRestore) throw Error("Capture already in progress.")
    const original = [scrollX, scrollY]
    const changed = []
    function set(el, key, value) {
      const style = el.style
      changed.push(() => style.setProperty(key, previous, priority))
      const previous = style.getPropertyValue(key),
        priority = style.getPropertyPriority(key)
      style.setProperty(key, value, "important")
    }
    const timer = setTimeout(() => window.__uikbRestore?.(), 60000)
    window.__uikbRestore = () => {
      clearTimeout(timer)
      for (const undo of changed.reverse()) undo()
      window.scrollTo({ left: original[0], top: original[1], behavior: "instant" })
      delete window.__uikbRestore
    }
    set(root, "scroll-snap-type", "none")
    const fixed = []
    for (const el of document.body.querySelectorAll("*")) {
      const position = getComputedStyle(el).position
      if (position === "fixed") fixed.push(el)
      if (position === "sticky") set(el, "position", "relative")
    }
    window.__uikbRestore.hide = () => {
      for (const el of fixed) set(el, "opacity", "0")
    }
  }
  if (!window.__uikbRestore) return null
  if (command === "hide") window.__uikbRestore.hide()
  window.scrollTo({ left: 0, top: y, behavior: "instant" })
  await new Promise((resolve) => setTimeout(resolve, 200))
  return {
    y: scrollY,
    height: root.scrollHeight,
    width: root.clientWidth,
    view: root.clientHeight,
    overflow: root.scrollWidth > root.clientWidth + 1,
    path: location.pathname,
  }
}

export async function capture(tab) {
  if (!/^https?:\/\//.test(tab.url || "") || tab.incognito)
    throw Error("Use a regular HTTP or HTTPS demo tab.")
  let doc
  async function active() {
    const [current] = await chrome.tabs.query({ active: true, windowId: tab.windowId })
    if (current?.id !== tab.id) throw Error("The active tab changed. Capture again.")
  }
  async function run(func, ...args) {
    if (args[0] !== "end") await active()
    const [frame] = await chrome.scripting.executeScript({
      target: { tabId: tab.id, ...(doc ? { documentIds: [doc] } : {}) },
      func,
      args,
    })
    if (!frame?.documentId) throw Error("Unable to access the document.")
    doc = frame.documentId
    return frame.result
  }
  let first, canvas
  try {
    const bounds = await run(scrollPage, "start", 0)
    if (
      !bounds ||
      bounds.overflow ||
      bounds.height > 32000 ||
      bounds.height * bounds.width > 40000000 ||
      bounds.height > bounds.view * 35
    )
      throw Error(
        "Page too large or horizontally scrollable. Try a wider viewport or a shorter screen."
      )
    first = await run(snapshot)
    if (first.error) throw Error(first.error)
    const { width, height } = first.page
    const step = bounds.view
    canvas = new OffscreenCanvas(width, height)
    const ctx = canvas.getContext("2d")
    let last = 0
    for (let top = 0; top < height; top += step) {
      const pos = await run(
        scrollPage,
        top === step ? "hide" : "scroll",
        Math.min(top, height - step)
      )
      if (
        !pos ||
        pos.height !== height ||
        pos.width !== width ||
        pos.view !== step ||
        pos.path !== first.source.path ||
        Math.abs(pos.y - Math.min(top, height - step)) > 1
      )
        throw Error("Layout changed during capture. Let the page finish loading and retry.")
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, last + 600 - Date.now())))
      await active()
      const data = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" })
      last = Date.now()
      await active()
      const bitmap = await createImageBitmap(await (await fetch(data)).blob())
      const sx = bitmap.width / first.viewport.width,
        sy = bitmap.height / first.viewport.height
      const rows = Math.min(step, height - top)
      ctx.drawImage(bitmap, 0, (top - pos.y) * sy, width * sx, rows * sy, 0, top, width, rows)
      bitmap.close()
    }
    const end = await run(scrollPage, "scroll", 0)
    if (end?.height !== height || end.path !== first.source.path)
      throw Error("Page changed during capture.")
  } finally {
    if (doc) await run(scrollPage, "end", 0).catch(() => {})
  }
  const blob = await canvas.convertToBlob({ type: "image/png" })
  const png = await pngData(blob)
  const id = crypto.randomUUID()
  await chrome.storage.session.set({
    [id]: { id, capturedAt: new Date().toISOString(), ...first, png },
  })
  try {
    await chrome.tabs.create({ url: chrome.runtime.getURL("review.html#" + id) })
  } catch (error) {
    await chrome.storage.session.remove(id)
    throw error
  }
}

let busy = false
chrome.action.onClicked.addListener(async (tab) => {
  if (busy) return
  busy = true
  try {
    await chrome.action.setBadgeText({ text: "…" })
    await capture(tab)
  } catch (error) {
    await chrome.tabs.create({
      url: chrome.runtime.getURL("review.html?error=" + encodeURIComponent(error.message)),
    })
  } finally {
    busy = false
    await chrome.action.setBadgeText({ text: "" })
  }
})
