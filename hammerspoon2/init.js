// Hammerspoon 2 config: hold F18 (Caps Lock on the MacBook via kanata, a tap-hold key on ZMK)
// and press a key to switch apps or move windows.
// API reference: hs.docs.show() or https://www.hammerspoon.org/2

// ---- Key map (edit here) -------------------------------------------------
// Keys already taken (check before adding an app binding): see WINDOW_ACTIONS and
// GLOBAL_ACTIONS below. shift + an app key cycles that app's windows.
const APPS = {
  //Left hand
  t: "com.microsoft.teams2",
  r: "md.obsidian",
  c: "com.google.Chrome",
  z: "com.microsoft.Outlook",
  x: "net.kovidgoyal.kitty",
  v: "org.keepassxc.keepassxc",
  //Right hand
  y: "com.anthropic.claudefordesktop",
  u: "com.microsoft.edgemac",
  i: "com.citrix.receiver.icaviewer.mac",
  o: "com.microsoft.VSCode",
  p: "com.tdesktop.Telegram",
}

// Per-window memory for the layout toggles: id -> { kind, before, after }.
// Compare against the frame we got after applying the layout, not the target frame,
// because some apps can't reach the exact size.
const layouts = new Map()
const near = (a, b) =>
  Math.abs(a.x - b.x) < 5 && Math.abs(a.y - b.y) < 5 &&
  Math.abs(a.w - b.w) < 5 && Math.abs(a.h - b.h) < 5

// Apply a layout, or undo it if this same layout is already active on the window.
// Switching between layouts keeps the original frame, so one undo returns to it.
function toggleLayout(win, kind, apply) {
  const saved = layouts.get(win.id)
  const active = saved && near(win.frame, saved.after)
  if (active && saved.kind === kind) {
    win.moveAndResize(saved.before, 0)
    layouts.delete(win.id)
    return
  }
  const before = active ? saved.before : win.frame
  apply(win)
  layouts.set(win.id, { kind, before, after: win.frame })
}

const CENTER_SIZE = { w: 0.6, h: 0.8 } // fraction of the screen's usable area

function centerView(win) {
  const s = win.screen.frame
  const w = s.w * CENTER_SIZE.w
  const h = s.h * CENTER_SIZE.h
  // moveAndResize needs a real HSRect; a plain {x, y, w, h} object throws.
  win.moveAndResize(new HSRect(s.x + (s.w - w) / 2, s.y + (s.h - h) / 2, w, h), 0)
}

const WINDOW_ACTIONS = {
  f: {
    label: "maximize / restore",
    run: (win) => toggleLayout(win, "maximize", (w) => hs.window.maximize(w)),
  },
  ";": { label: "centered view / restore", run: (win) => toggleLayout(win, "center", centerView) },
  h: { label: "left half", run: (win) => hs.window.moveToLeftHalf(win) },
  l: { label: "right half", run: (win) => hs.window.moveToRightHalf(win) },
  d: {
    label: "next display",
    run: (win) => win.moveAndResize(win.screen.next().frame, 0),
  },
}

// kVK_F18. The name "f18" is not documented in the key map, so use the raw code.
const HOLD_KEY = 79

// true: log whether the F18 hotkey registered, plus F18 and the keys pressed while it is held.
const DEBUG = false
// --------------------------------------------------------------------------

hs.window.animationDuration = 0

const modal = hs.hotkey.createModal()

// Some apps run several processes under one bundle ID (Citrix Viewer runs two). matchingBundleID
// returns the first one, which may own no window, so prefer the one that has windows.
function appFor(bundleID) {
  const apps = hs.application.runningApplications().filter((a) => a.bundleID === bundleID)
  return apps.find((a) => a.allWindows.length > 0) ?? apps[0] ?? null
}

// Toggle: focus the app, or hide it if it is already frontmost.
// launchOrFocus also picks the first process, so activate the right one directly when it has windows.
// Without windows, keep launchOrFocus: it launches the app or reopens a window.
function toggleApp(bundleID) {
  const app = appFor(bundleID)
  if (app?.isActive) {
    app.hide()
  } else if (app?.allWindows.length) {
    app.unhide()
    app.activate()
  } else {
    hs.application.launchOrFocus(bundleID)
  }
}

// Focus the next window of the app, in a stable (window id) order. Complements cmd+`,
// which only cycles the frontmost app.
function cycleWindows(bundleID) {
  const app = appFor(bundleID)
  const wins = app
    ? hs.window.windowsForApp(app).filter((w) => w.isStandard).sort((a, b) => a.id - b.id)
    : []
  if (wins.length === 0) {
    hs.application.launchOrFocus(bundleID)
    return
  }
  const focusedID = hs.window.focusedWindow()?.id
  // findIndex is -1 when another app is focused, so the first window is picked.
  const next = wins[(wins.findIndex((w) => w.id === focusedID) + 1) % wins.length]
  app.unhide()
  if (next.isMinimized) next.unminimize()
  next.focus()
}

for (const [key, bundleID] of Object.entries(APPS)) {
  modal.bind([], key, () => toggleApp(bundleID))
  modal.bind(["shift"], key, () => cycleWindows(bundleID))
}

for (const [key, action] of Object.entries(WINDOW_ACTIONS)) {
  modal.bind([], key, () => {
    const win = hs.window.focusedWindow()
    if (win) action.run(win)
  })
}

// Previous app, like cmd+tab on one key. Hammerspoon itself (chooser, alerts) is ignored
// so it never becomes the "previous" app.
const SELF = hs.appinfo.bundleIdentifier
const frontmost = hs.application.frontmost()
let currentApp = frontmost?.bundleID === SELF ? null : frontmost
let previousApp = null
hs.application.on("didActivate", (app) => {
  if (!app || app.bundleID === SELF || app.bundleID === currentApp?.bundleID) return
  previousApp = currentApp
  currentApp = app
})

function focusPreviousApp() {
  if (!previousApp?.isRunning) return
  previousApp.unhide()
  previousApp.activate()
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

let cheatSheet = null
function showCheatSheet() {
  const rows = [
    ...Object.entries(APPS).map(([key, id]) => `${key}   ${appLabel(id)}`),
    ...Object.entries({ ...WINDOW_ACTIONS, ...GLOBAL_ACTIONS }).map(
      ([key, action]) => `${key}   ${action.label}`,
    ),
    "",
    "app key again = hide it",
    "shift + app key = next window of that app",
  ]
  cheatSheet?.close()
  cheatSheet = hs.ui.alert(rows.join("\n")).duration(60).show()
}

function appLabel(bundleID) {
  const path = hs.application.pathForBundleID(bundleID)
  // filter(Boolean) drops the empty segment left by a trailing slash in the path.
  const name = path?.split("/").filter(Boolean).pop()?.replace(/\.app$/, "")
  return name || bundleID
}

// Actions that do not need a focused window. Their labels feed the cheat sheet.
const GLOBAL_ACTIONS = {
  space: { label: "window chooser", run: showWindowChooser },
  tab: { label: "previous app", run: focusPreviousApp },
  "/": { label: "this cheat sheet", run: showCheatSheet },
}
for (const [key, action] of Object.entries(GLOBAL_ACTIONS)) {
  modal.bind([], key, action.run)
}

modal.onExit = () => {
  cheatSheet?.close()
  cheatSheet = null
}

const holdHotkey = hs.hotkey.bind([], HOLD_KEY, () => modal.enter(), () => modal.exit())

if (DEBUG) {
  console.log(`F18 hotkey: ${!holdHotkey ? "failed to register" : holdHotkey.isEnabled() ? "enabled" : "disabled"}`)
  const t = hs.eventtap.eventTypes
  // Only F18 and keys pressed while it is held are logged, so normal typing (passwords) never
  // reaches the console. globalThis keeps the watcher from being garbage-collected.
  globalThis.debugTap = hs.eventtap.addWatcher([t.keyDown, t.keyUp], (e) => {
    if (e.keyCode === HOLD_KEY || modal.isActive) {
      console.log(`${e.name} code=${e.keyCode} flags=[${e.flags}] modal=${modal.isActive}`)
    }
  }, true)
  if (globalThis.debugTap) globalThis.debugTap.start()
  else console.log("debug key watcher failed to start")
}

// Untracked, per-machine extras (e.g. a VDI client binding). Optional.
try {
  require("./local.js")
} catch (_) {}
