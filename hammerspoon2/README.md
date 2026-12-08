# Hammerspoon 2 setup

Keyboard-driven app switching and window actions on macOS. Hold **F18**, then press a key.

| Key | Action |
|---|---|
| `t r c x y u i o p` (Teams, Obsidian, Chrome, kitty, Claude, Edge, Citrix Viewer, VS Code, Telegram) | Focus app, or hide it if already frontmost (launches if not running) |
| `shift` + app key | Focus the next window of that app (stable order; cmd+` only cycles the frontmost app) |
| `tab` | Back to the previous app, like cmd+tab on one key |
| `f` | Toggle maximize / restore previous size |
| `;` | Centered view (60% x 80% of the screen); press again to restore |
| `h` / `l` | Left / right half |
| `d` | Move to next display and maximize |
| `/` | Cheat sheet of all bindings, shown while F18 is held. Built from `APPS`, `WINDOW_ACTIONS` and `GLOBAL_ACTIONS`, so it needs no upkeep |
| `space` | Window chooser: search every window by title (incl. minimized, hidden, other Spaces) |

The key map lives at the top of `init.js`. To add a binding, add one entry to `APPS`, `WINDOW_ACTIONS` or `GLOBAL_ACTIONS`; nothing else needs editing. Per-machine extras go in `local.js` (gitignored, loaded if present).

## Adding an app: find its bundle ID

`APPS` in `init.js` maps a key to a bundle ID. Pick a key that is free (see the comment above `APPS` for window keys).

```sh
# Installed app, by name
osascript -e 'id of app "Telegram"'

# Installed app, by path
mdls -raw -name kMDItemCFBundleIdentifier "/Applications/Telegram.app"

# Bundle IDs of all running apps, useful for helpers with no entry in /Applications
# (e.g. Citrix Viewer only exists while a session is open)
osascript -e 'tell application "System Events" to get bundle identifier of every application process whose background only is false'

# Map one ID back to a name to be sure
osascript -e 'tell application "System Events" to get name of (first application process whose bundle identifier is "md.obsidian")'
```

Or from Hammerspoon: focusing the app moves focus away from the console, so delay the call, then switch to the app within 3 seconds:
```js
hs.timer.doAfter(3, () => console.log(hs.application.frontmost().bundleID))
```

Apps whose bundle ID is employer- or machine-specific go in the gitignored `local.js`, not in the public `init.js`.

## Where F18 comes from

| Keyboard | Source |
|---|---|
| ZMK split board | `&my_mt F18 ESCAPE` on the mac base layer (tap = Esc, hold = F18) in `boards/shields/s1v1/ergo_s1_v1.keymap` |
| MacBook built-in | Caps Lock remapped to F18 with `hidutil` (see below) |

Hammerspoon matches F18 by key code 79 (`kVK_F18`), because the name `f18` is not in its documented key map.

## Manual setup (once per Mac)

### 1. Hammerspoon
Install Hammerspoon 2 and grant it Accessibility in System Settings > Privacy & Security.
Point it at this folder's `init.js`, then use "Reload Config" from the menu bar icon after edits.

### 2. Caps Lock -> F18 (built-in keyboard)
`hidutil` mappings reset on reboot, so `caps-to-f18.plist` reapplies it at every login.

Install:
```sh
cp caps-to-f18.plist ~/Library/LaunchAgents/local.caps-to-f18.plist
launchctl load ~/Library/LaunchAgents/local.caps-to-f18.plist
```

Verify:
```sh
# Built-in keyboard only
hidutil property --matching '{"PrimaryUsagePage":1,"PrimaryUsage":6,"Product":"Apple Internal Keyboard / Trackpad"}' --get UserKeyMapping
```
Expected: `Src = 30064771129` (Caps Lock) and `Dst = 30064771181` (F18).
`hidutil` prints decimal, not hex: `0x700000039` = `30064771129`, `0x70000006D` = `30064771181`.
A bare `hidutil property --get UserKeyMapping` lists every HID device (hundreds of lines), so use `--matching`.

If the output is empty, the mapping is not active. The loaded agent does not prove it ran at the right time, so check `hidutil`, not `launchctl`. Reapply by hand with the command from the plist.

Uninstall (this clears the mapping, so do not run it as a "check"):
```sh
launchctl unload ~/Library/LaunchAgents/local.caps-to-f18.plist
rm ~/Library/LaunchAgents/local.caps-to-f18.plist
hidutil property --set '{"UserKeyMapping":[]}'
```

Changing the mapping: edit the plist, then `launchctl unload` and `launchctl load` it again.
The HID usage codes are `0x7000000` + the usage ID from the
[USB HID usage tables](https://usb.org/document-library/hid-usage-tables-15) (Keyboard/Keypad page): Caps Lock = `0x39`, F18 = `0x6D`.

## Verify

1. Hold Caps, press `x`: kitty focuses. Press `x` again: it hides.
2. Same with the ZMK F18 key.
3. Hold Caps, press `d` with a window focused: it moves to the other display, maximized.
4. Open Chrome, then Teams. Hold Caps, press `tab`: Chrome focuses. Again: Teams.
5. Hold Caps, press `;`: the window shrinks to a centered view. Press again: it restores.
6. With two Chrome windows, hold Caps + shift, press `c`: it cycles between them.
7. Hold Caps, press `space`: the window chooser opens. Type part of a title, press Return to focus it, Esc to dismiss.

## Troubleshooting

- **Caps still toggles caps lock:** check `hidutil property --get UserKeyMapping`, and that Caps Lock is at its default in System Settings > Keyboard > Keyboard Shortcuts > Modifier Keys.
- **Nothing happens on hold + key:** check Accessibility permission, then open the Hammerspoon console for errors.
- **The ZMK key types Esc, and repeats it when held:** the board is on the WIN base layer (plain `&kp ESCAPE`), or its firmware predates the F18 binding. Switch to the MAC layer from the system layer, and rebuild and flash both halves if it persists.
- **Check what key a keyboard really sends:** add this to the gitignored `local.js`, reload, press the key, and read the console. F18 is `code=79`. Delete it afterwards, because it logs every keystroke.
  ```js
  const t = hs.eventtap.eventTypes
  globalThis.dbg = hs.eventtap.addWatcher([t.keyDown, t.keyUp],
    (e) => console.log(`${e.name} code=${e.keyCode} flags=[${e.flags}]`), true)
  globalThis.dbg.start()
  ```
- **A window is missing from the chooser:** it needs a title and must be a standard window. Windows on other Spaces only appear once macOS has exposed them to Hammerspoon (for example after you visited that Space once).
- **Hotkeys dead in a password field:** macOS secure input blocks event taps there. This is expected.
- **MDM blocks `hidutil` or LaunchAgents:** fall back to a modifier chord bound in `init.js` instead of F18.


