import { snapshot } from "./snapshot.js"

async function read(tab) {
  const [active] = await chrome.tabs.query({ active: true, windowId: tab.windowId })
  if (active?.id !== tab.id) throw Error("The active tab changed. Capture again.")
  const [frame] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: snapshot,
  })
  if (!frame?.result) throw Error("Could not inspect this page.")
  return frame
}

async function capture(tab) {
  if (!/^https?:\/\//.test(tab.url || "") || tab.incognito)
    throw Error("Use a regular HTTP or HTTPS demo tab.")
  const first = await read(tab)
  if (first.result.error) throw Error(first.result.error)
  const png = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "png" })
  const last = await read(tab)
  if (
    first.documentId !== last.documentId ||
    JSON.stringify(first.result) !== JSON.stringify(last.result)
  )
    throw Error("The screen changed during capture. Wait for it to settle and retry.")
  const id = crypto.randomUUID()
  // Session storage transfers the draft once to the review tab. No persistent write until Save.
  await chrome.storage.session.set({
    [id]: { id, capturedAt: new Date().toISOString(), ...first.result, png },
  })
  try {
    await chrome.tabs.create({ url: chrome.runtime.getURL("review.html#" + id) })
  } catch (error) {
    await chrome.storage.session.remove(id)
    throw error
  }
}

chrome.action.onClicked.addListener((tab) => {
  capture(tab).catch((error) =>
    chrome.tabs.create({
      url: chrome.runtime.getURL("review.html?error=" + encodeURIComponent(error.message)),
    })
  )
})
