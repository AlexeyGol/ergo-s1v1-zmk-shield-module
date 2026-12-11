# Kanata macOS cheatsheet

Config: `kanata_config_mac.kbd`. Applies only to the MacBook built-in keyboard.
Hammerspoon part: `../hammerspoon2/init.js`.

Terms: **tap** = quick press, **hold** = press and keep down.

## Timings

| Setting | Value | Meaning |
|---|---|---|
| `hold-time` | 220 ms | hold threshold for Caps, Space |
| `copy-paste-hold-time` | 250 ms | hold threshold for `c`, `v` |
| `tap-hold-require-prior-idle` | 150 ms | a home row key pressed within 150 ms after another key is always a tap (protects fast typing) |
| chord window | 45 ms | both keys of a chord must go down within 45 ms |
| `chords-v2-min-idle` | 150 ms | chords work only after 150 ms without key presses, so rolls like "er" or "ui" stay letters while typing |

## Home row mods

Hold the key and press a key **on the other hand** to get the modifier. Same-hand keys stay plain letters.

| Left | `a` | `s` | `d` | `f` |
|---|---|---|---|---|
| Hold | Ctrl | Alt | Shift | Cmd |

| Right | `j` | `k` | `l` | `;` |
|---|---|---|---|---|
| Hold | Cmd | Shift | Alt | Ctrl |

Example: hold `f`, tap `c` = Cmd+C.

## Hold shortcuts

| Hold | Result |
|---|---|
| `c` | Cmd+C (copy), sent once |
| `v` | Cmd+V (paste), sent once |
| Caps Lock | tap = Esc, hold = F18 (Hammerspoon layer, see below) |
| Space | tap = Space, hold = nav layer (see below) |

## Top row (F-keys)

kanata grabs the built-in keyboard, so macOS no longer maps the top row to media keys by itself. The config does it:

| Key | F1 | F2 | F3 | F4-F6 | F7 | F8 | F9 | F10 | F11 | F12 |
|---|---|---|---|---|---|---|---|---|---|---|
| Tap | brightness - | brightness + | Mission Control | plain F4-F6 | prev | play/pause | next | mute | volume - | volume + |
| fn + key | F1 | F2 | F3 | F4-F6 | F7 | F8 | F9 | F10 | F11 | F12 |

F4-F6 (Spotlight, Dictation, Do Not Disturb) have no kanata key name, so they stay plain F-keys.

## Chords (press both keys together)

| Keys | Result |
|---|---|
| `e` + `r` | Backspace |
| `u` + `i` | Delete |
| `m` + `,` | Ctrl+Space (switch input source) |
| `d` + `k` | Caps word for 2 s |

## Nav layer (hold Space)

Home row mods are off in this layer.

| Keys | Action |
|---|---|
| `e` / `s` `d` `f` | up / left down right |
| `i` / `j` `k` `l` | up / left down right |
| `w` `u` | Cmd+Left (line start) |
| `r` `o` | Cmd+Right (line end) |
| `q` `p` | PageUp |
| `a` `;` | PageDown |
| `h` | Backspace |
| `y` | Delete |
| `x` `b` `n` | Cmd+Tab (app switcher) |
| `c` `m` | Ctrl+Left (previous Space) |
| `v` `,` | Ctrl+Right (next Space) |
| `.` | Ctrl+Up (Mission Control) |

## F18 layer (hold Caps Lock, handled by Hammerspoon)

Apps (press again = hide, add Shift = next window of that app):

| Key | App |
|---|---|
| `t` | Teams |
| `r` | Obsidian |
| `c` | Chrome |
| `e` | Outlook |
| `x` | kitty |
| `y` | Claude |
| `u` | Edge |
| `i` | Citrix Viewer |
| `o` | VS Code |
| `p` | Telegram |

Windows:

| Key | Action |
|---|---|
| `f` | maximize / restore |
| `;` | centered view / restore |
| `h` | left half |
| `l` | right half |
| `d` | next display |
| `Space` | window chooser (search all windows) |
| `Tab` | previous app |
| `/` | show the live cheat sheet |

## Troubleshooting

- Letter turns into a modifier (for example `†` instead of a letter): raise `tap-hold-require-prior-idle`.
- Hold shortcut does not fire: lower `hold-time` or `copy-paste-hold-time`.
- Hold shortcut fires while typing: raise it.
- Validate after edits: `kanata --check --cfg kanata_config_mac.kbd`.
- Restart steps: `kanata_mac_restart.md`.
