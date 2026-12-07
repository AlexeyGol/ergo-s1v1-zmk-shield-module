# Task: baseline keyboard-centric setup on macOS (kanata + Hammerspoon 2)

## Goal
Keyboard-driven app switching and basic window actions on a MacBook + one external monitor.
Workflow: mostly one maximized app at a time, frequent switching, occasional side-by-side.
No tiling window manager.

## Keyboards
- Built-in MacBook keyboard: remapped by kanata (this task).
- External ZMK split keyboard: has its own firmware (Esc key = tap Esc / hold F18, own home row mods).
  kanata must NOT process it. Out of scope.

## Constraints
- Corporate, MDM-managed Mac. kanata requires the Karabiner-DriverKit-VirtualHIDDevice driver and runs
  as root via LaunchDaemon. STOP and report back if the driver can't be installed/activated
  (systemextensionsctl list must show it [activated enabled]) — don't work around MDM.
- No SIP changes. No Karabiner-Elements app (the driver package only).
- Hammerspoon 2 (JavaScript, v1.0.0-beta.x, requires macOS 27+). Do NOT use v1 Lua APIs.
  Verify every call against hs.docs.show() or https://www.hammerspoon.org/2.
- Configs will live in a public dotfiles repo: no client/employer names, hostnames, tokens or
  absolute user paths. Work-specific bits go in an untracked local.js (try/require, .gitignore'd).

## 1. kanata (built-in keyboard only)
- Install the driver package + activate it; install kanata; run it via LaunchDaemon at boot.
  Grant Input Monitoring as needed.
- Remove any existing Caps Lock remap (System Settings > Keyboard > Modifier Keys > Caps Lock = default).
- defcfg: restrict to the internal keyboard with macos-dev-names-include (get the exact device name
  from kanata's device listing), or exclude the ZMK board with macos-dev-names-exclude.
  process-unmapped-keys yes.
- caps: tap = esc, hold = f18.
- Home row mods on a s d f / j k l ; — modifier order: <user to specify, match ZMK board>.
  Use kanata's HRM-friendly tap-hold variants (see its home-row-mod sample configs), not plain tap-hold.
  Start with ~200ms timing; keep timings in defvar for tuning.
- Keep the .kbd file portable (no macOS-only paths) so it can be reused on Linux.

## 2. Hammerspoon 2 init.js
- hs.window.animationDuration = 0
- F18 = hold modifier: hs.hotkey.createModal() with no trigger;
  hs.hotkey.bind([], "f18", () => modal.enter(), () => modal.exit())  (fallback key code 79).
  No Escape logic here — taps are handled by kanata/ZMK.
- App bindings in the modal: if app is active -> app.isHidden = true;
  else hs.application.launchOrFocus(bundleID) (Promise). Lookup via hs.application.matchingBundleID().
    t com.googlecode.iterm2 | b com.google.Chrome | c com.microsoft.VSCode | m com.microsoft.teams2
    o com.microsoft.Outlook | n md.obsidian | p com.postmanlabs.mac | v <VDI client, generic name>
- Window actions in the modal on hs.window.focusedWindow():
    f maximize (hs.window.maximize) | h left half (hs.window.moveToLeftHalf)
    l right half (hs.window.moveToRightHalf)
    d next display + maximize (win.screen.next(), win.moveAndResize(target.frame, 0))
- Single key-map table at the top of the file.

## 3. Acceptance checks
- Built-in keyboard: tap Caps -> Esc; hold Caps + T -> iTerm focused, again -> hidden.
- Same via the ZMK board's F18 key. ZMK keys pass through kanata untouched.
- Home row mods: normal fast typing produces no accidental modifiers; holding d + c copies (per chosen order).
- Hold + D moves the focused window to the other monitor, maximized. App not running -> launches.
- Config reloads cleanly; kanata survives reboot.

## Out of scope
AeroSpace/yabai/tiling, Raycast, ZMK firmware changes.