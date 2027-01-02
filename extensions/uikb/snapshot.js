// Chrome serializes this function for execution in the active tab's isolated world.
export function snapshot() {
  const root = document.documentElement
  const width = innerWidth,
    height = innerHeight
  const page = { width: root.clientWidth, height: Math.max(root.scrollHeight, root.clientHeight) }
  const hints = {
    input: "components-input",
    "select-trigger": "components-select",
    button: "components-button",
    badge: "components-badge",
    table: "components-table",
  }
  let count = 0,
    scanned = 0,
    truncated = false,
    unsupported = false
  const short = (text) => text?.replace(/\s+/g, " ").trim().slice(0, 120) || undefined
  function walk(el, depth) {
    if (++scanned > 12000 || count >= 2500 || depth > 90) {
      truncated = true
      return null
    }
    if (el.matches("script,style,noscript,link,template,meta")) return null
    const css = getComputedStyle(el)
    if (css.display === "none" || css.opacity === "0") return null
    const rect = el.getBoundingClientRect()
    const visible =
      rect.width > 1 &&
      rect.height > 1 &&
      rect.right > 0 &&
      rect.bottom > 0 &&
      rect.left < width &&
      rect.top < page.height &&
      css.visibility === "visible"
    if (visible && el.matches("input[type=password]"))
      throw Error("Visible password field. Use a screen without credentials.")
    const children = []
    if (!el.matches("input,textarea,select,svg,iframe,canvas,[contenteditable]")) {
      for (const child of el.children) {
        const node = walk(child, depth + 1)
        if (node) children.push(node)
        if (scanned > 12000 || count >= 2500) break
      }
    }
    if (!visible && !children.length) return null
    if (el.shadowRoot || el.matches("iframe,canvas")) unsupported = true
    const slot = short(el.getAttribute("data-slot"))
    const tag = el.localName
    const node = {
      tag,
      slot,
      role: short(el.getAttribute("role")),
      label: short(el.getAttribute("aria-label") || el.getAttribute("alt")),
    }
    if (visible) {
      node.bounds = [rect.x, rect.y, rect.width, rect.height].map(Math.round)
      if (!el.matches("input,textarea,select,svg,[contenteditable]")) {
        node.text = short(
          Array.from(el.childNodes)
            .filter((n) => n.nodeType === 3)
            .map((n) => n.textContent)
            .join(" ")
        )
      }
      if (Object.hasOwn(hints, slot)) node.storybookHint = hints[slot]
      if (el.matches("input")) node.type = el.type
      if (el.matches("input[type=checkbox],input[type=radio]")) node.checked = el.checked
      if (el.matches(":disabled")) node.disabled = true
      for (const key of [
        "aria-pressed",
        "aria-expanded",
        "aria-selected",
        "aria-checked",
        "aria-invalid",
        "data-state",
      ]) {
        if (el.hasAttribute(key)) node[key] = short(el.getAttribute(key))
      }
      node.style = {
        display: css.display,
        direction: css.flexDirection,
        gap: css.gap,
        padding: css.padding,
        radius: css.borderRadius,
        background: css.backgroundColor,
        color: css.color,
        fontSize: css.fontSize,
        fontWeight: css.fontWeight,
      }
    }
    if (children.length) node.children = children
    count++
    return node
  }
  try {
    const tree = walk(document.body, 0)
    if (truncated)
      return { error: "This page is too complex for a reliable capture. Try a simpler view." }
    if (!tree) return { error: "No visible content found." }
    return {
      schemaVersion: 2,
      page,
      heading: short(document.querySelector("h1")?.innerText),
      source: { origin: location.origin, path: location.pathname },
      viewport: { width, height, scrollX, scrollY, devicePixelRatio },
      brand: short(root.dataset.brand),
      darkClass: root.classList.contains("dark"),
      nodeCount: count,
      opaqueContent: unsupported,
      tree,
    }
  } catch (error) {
    return { error: error.message }
  }
}
