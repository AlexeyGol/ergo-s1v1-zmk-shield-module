// Hammerspoon 2 config: hold F18 (Caps Lock on the MacBook via hidutil, a tap-hold key on ZMK)
// and press a key to switch apps or move windows.
// API reference: hs.docs.show() or https://www.hammerspoon.org/2

// ---- Key map (edit here) -------------------------------------------------
// Window action keys already taken (check before adding an app binding):
//   f toggle maximize | h left half | l right half | d next display | space window chooser | / cheat sheet
const APPS = {
  //Left hand
  t: "com.microsoft.teams2",
  r: "md.obsidian",
  c: "com.google.Chrome",
  x: "net.kovidgoyal.kitty",
  //Right hand
  y: "com.anthropic.claudefordesktop",
  u: "com.microsoft.edgemac",
  i: "com.citrix.receiver.icaviewer.mac",
  o: "com.microsoft.VSCode",
  p: "com.tdesktop.Telegram",
}

// Per-window memory for the maximize toggle: id -> { before, after }.
// Compare against the frame we got after maximizing, not the screen frame,
// because some apps can't reach the exact screen size.
const maximized = new Map()
const near = (a, b) =>
  Math.abs(a.x - b.x) < 5 && Math.abs(a.y - b.y) < 5 &&
  Math.abs(a.w - b.w) < 5 && Math.abs(a.h - b.h) < 5

function toggleMaximize(win) {
  const saved = maximized.get(win.id)
  if (saved && near(win.frame, saved.after)) {
    win.moveAndResize(saved.before, 0)
    maximized.delete(win.id)
    return
  }
  const before = win.frame
  hs.window.maximize(win)
  maximized.set(win.id, { before, after: win.frame })
}

const WINDOW_ACTIONS = {
  f: toggleMaximize,
  h: (win) => hs.window.moveToLeftHalf(win),
  l: (win) => hs.window.moveToRightHalf(win),
  d: (win) => {
    const target = win.screen.next()
    win.moveAndResize(target.frame, 0)
  },
}

// kVK_F18. The name "f18" is not documented in the key map, so use the raw code.
const HOLD_KEY = 79
// --------------------------------------------------------------------------

hs.window.animationDuration = 0

const modal = hs.hotkey.createModal()

// Toggle: focus the app, or hide it if it is already frontmost.
function toggleApp(bundleID) {
  const app = hs.application.matchingBundleID(bundleID)
  if (app && app.isActive) {
    app.hide()
  } else {
    hs.application.launchOrFocus(bundleID)
  }
}

for (const [key, bundleID] of Object.entries(APPS)) {
  modal.bind([], key, () => toggleApp(bundleID))
}

for (const [key, action] of Object.entries(WINDOW_ACTIONS)) {
  modal.bind([], key, () => {
    const win = hs.window.focusedWindow()
    if (win) action(win)
  })
}

// Fuzzy window switcher. Complements cmd+`: it also finds minimized windows,
// hidden apps and windows on other Spaces.
const chooser = hs.chooser.create()
chooser.placeholder = "Switch window"
chooser.onSelect = (choice) => {
  if (!choice) return
  const win = hs.window.forID(choice.windowID)
  if (!win) return
  win.application?.unhide()
  if (win.isMinimized) win.unminimize()
  win.focus()
}

function showWindowChooser() {
  // Windows on the current Space come first, front to back; the rest keep API order.
  const rank = new Map(hs.window.orderedWindows().map((w, i) => [w.id, i]))
  const rankOf = (w) => rank.get(w.id) ?? Infinity
  const choices = hs.window.allWindows()
    .filter((w) => w.isStandard && w.title)
    .sort((a, b) => rankOf(a) - rankOf(b))
    .map((w) => ({
      text: w.title,
      subText: w.application?.name ?? "",
      image: HSImage.fromAppBundle(w.application?.bundleID ?? "") ?? undefined,
      windowID: w.id,
    }))
  chooser.setChoices(choices)
  chooser.show()
}

modal.bind([], "space", showWindowChooser)

// Cheat sheet, built from APPS so it cannot go stale. Window labels are listed by hand
// because WINDOW_ACTIONS only holds functions.
const WINDOW_HELP = {
  f: "maximize / restore",
  h: "left half",
  l: "right half",
  d: "next display",
  space: "window chooser",
}

function appLabel(bundleID) {
  const path = hs.application.pathForBundleID(bundleID)
  // filter(Boolean) drops the empty segment left by a trailing slash in the path.
  const name = path?.split("/").filter(Boolean).pop()?.replace(/\.app$/, "")
  return name || bundleID
}

let cheatSheet = null
function showCheatSheet() {
  const rows = [
    ...Object.entries(APPS).map(([key, id]) => `${key}   ${appLabel(id)}`),
    ...Object.entries(WINDOW_HELP).map(([key, text]) => `${key}   ${text}`),
    "",
    "app key again = hide it",
  ]
  cheatSheet?.close()
  cheatSheet = hs.ui.alert(rows.join("\n")).duration(60).show()
}
modal.onExit = () => {
  cheatSheet?.close()
  cheatSheet = null
}

modal.bind([], "/", showCheatSheet)

hs.hotkey.bind([], HOLD_KEY, () => modal.enter(), () => modal.exit())

// Untracked, per-machine extras (e.g. a VDI client binding). Optional.
try {
  require("./local.js")
} catch (_) {}
