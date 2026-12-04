# TTRPG Sheet Kit

*[Leggi in italiano](README.it.md)*

Keep your tabletop RPG character sheet in Obsidian and update it with a click.

TTRPG Sheet Kit turns small YAML blocks into **counters with −/+ buttons** and
**checkbox tracks**, and adds a **columns callout** to lay out the rest of the sheet.
Every click writes the new value back to the note as plain text, so your sheet
stays readable, searchable and synced like any other note.

It is system-agnostic: D&D, Fate, Pathfinder, Blades in the Dark, or your own homebrew.

**[Get it from Obsidian Community plugins](https://community.obsidian.md/plugins/ttrpg-sheet-kit)**

<p align="center">
  <img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plugin-00-overview.png" alt="A character sheet with ability scores, a hit point bar, checkbox tracks, conditions and a spell list in columns" width="560">
</p>

*See the [before and after comparison](#before-and-after) below.*

## Features

- **Counters** with −/+ buttons, optional minimum and maximum, custom step (Shift+click = ×5).
- **Checkbox tracks** for stress, spell slots, daily uses, inventory slots.
- **Clocks**: segmented circles for projects, threats and countdowns, as in Blades in the Dark and many indie games.
- **Bars** for hit points, XP or reputation, that change colour as they run low.
- **Vertical or horizontal layout**, with optional D&D ability modifiers (14 → +2).
- **Groups**: several titled groups in one block.
- **Columns callout** to put lists and text (even embedded notes) in two or three columns.
- **Insert commands**: pick a ready-made block from the command palette or the right-click menu, no syntax to remember.
- Works in **Reading view and Live Preview**, on desktop and mobile.
- **Type a value** directly: `25`, `+8` (healing), `-17` (damage).
- **Resets** for rests, sessions, scenes or any moment your game uses, with names you choose: one command brings every counter back to its starting point.
- **Undo** the last change, a whole reset included.
- **Conditions** and other on/off labels (Poisoned, Prone, Concentrating…) you toggle with a click.
- Changes only the number that changed: your formatting and YAML comments are kept.
- Interface in English and Italian (follows Obsidian's language).

## Installation

**From Community plugins** (recommended): in Obsidian go to Settings → Community plugins → Browse,
search "TTRPG Sheet Kit", then click Install and Enable.
You can also install it from its page on the [Obsidian community site](https://community.obsidian.md/plugins/ttrpg-sheet-kit).

**With BRAT** (to try pre-release versions): add `progressify/ttrpg-sheet-kit` in the [BRAT](https://github.com/TfTHacker/obsidian42-brat) plugin.

**Manually**: download `main.js`, `manifest.json` and `styles.css` from the
[latest release](https://github.com/progressify/ttrpg-sheet-kit/releases) into
`<vault>/.obsidian/plugins/ttrpg-sheet-kit/`, then enable the plugin in
Settings → Community plugins.

## Quick start

1. Open a note and run **TTRPG Sheet Kit: Insert block…** from the command palette (Cmd/Ctrl+P),
   or right-click in the editor and choose **Insert TTRPG Sheet Kit block…**.
2. Pick a template, for example *D&D ability scores*.
3. Click −/+ to change the values.

Every template also has its own command (`TTRPG Sheet Kit: Insert: …`) that you can bind
to a hotkey in Settings → Hotkeys.

## Counters

### Short form

````markdown
```ttrpgsk-counters
gold: 7
arrows: 18
fate_points: 2/3        # value/maximum
```
````

### Long form

````markdown
```ttrpgsk-counters
platinum_old: { label: "Platinum (old empire)", value: 6 }
hp:
  label: Hit points
  value: 24
  max: 30
stress: { type: track, max: 3, value: 1 }
```
````

| Field   | Meaning                                                  | Default   |
| ------- | -------------------------------------------------------- | --------- |
| `label` | displayed name (`name` works too)                        | the key   |
| `value` | current value, also as `2/3`                             | 0         |
| `max`   | maximum                                                  | none      |
| `min`   | minimum (`null` = no minimum)                            | 0         |
| `step`  | change per click (Shift+click = × 5)                     | 1         |
| `type`  | `number`, `track` for checkboxes (requires `max`), `clock` (see [Clocks](#clocks-clock)), `bar` (see [Bars](#bars-bar)) or `tags` (see [Conditions](#conditions-tags)) | `number`  |
| `mod`   | show the D&D modifier, e.g. 14 → (+2)                    | `false`   |
| `reset` | `{ on: <moment> \| [<moments>], to: max \| min \| <number> }`; moments are names you choose, see [Resets](#resets) | none |

In a track, clicking a box fills the track up to that box; clicking the last filled box empties it.

### Clocks (clock)

A `clock` is a circle split into `max` segments, filled clockwise from 12 o'clock: progress clocks,
threats, countdowns. The count is shown below.

````markdown
```ttrpgsk-counters
layout: horizontal
heist: { label: Heist plan, type: clock, max: 6, value: 2 }
alert: { label: Guards alerted, type: clock, max: 4, value: 1, color: red }
```
````

<p>
  <img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plugin-06-clocks.jpg" alt="Clocks for crew reputation, long-term projects and factions, partly filled in different colours" width="560">
</p>

- Click a segment to fill up to it; click the last filled one to empty it (like a track).
- `max` (1 to 12 segments) is required: without it, or with more segments, the counter is shown as a plain number.
- `color` works as for [bars](#bars-bar) (`colors` thresholds too). Resets and undo work as usual.

The **Clocks** template (**Insert block…**) adds both examples.

### Bars (bar)

A `bar` counter shows its value as a coloured bar, with −/+ next to the label. It needs a `max`.

````markdown
```ttrpgsk-counters
hp:
  label: Hit points
  type: bar
  value: 24/30
  colors: { 50%: yellow, 25%: red }   # optional: colour by threshold
  reset: { on: long, to: max }
xp: { label: Experience, type: bar, value: 300/900, step: 50, color: green }
```
````

- Click the bar to type a value (`25`, `+8`, `-17`), like any counter. Resets and undo work as usual.
- `color` is the base colour (default: the theme accent).
- `colors` lists thresholds: the bar takes the colour of the **lowest threshold the value is at or below**.
  Above, 15/30 HP is yellow and 7/30 is red. Thresholds are a percentage (`25%`) or a number (`10`).
- Colours: `red`, `orange`, `yellow`, `green`, `cyan`, `blue`, `purple`, `pink` (they follow your theme) or a code in quotes like `"#c33"` (without quotes, `#` starts a comment).

The **Bars (HP, XP)** template (**Insert block…**) adds both examples.

### Conditions (tags)

A `tags` counter is a set of labels you switch on and off with a click: conditions, states,
spell effects. `options` lists the labels, `value` the active ones.

````markdown
```ttrpgsk-counters
conditions:
  label: Conditions
  type: tags
  options: [Blinded, Charmed, Frightened, Poisoned, Prone, Restrained]
  value: [Poisoned]
  reset: { on: long, to: none }   # optional: clear them all with Reset…
  descriptions:                   # optional: a short rule for each label
    Poisoned: Disadvantage on attack rolls and ability checks.
    Prone: Can only crawl; your attacks have disadvantage.
```
````

<p>
  <img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plugin-05-conditions.png" alt="Conditions shown as labels, with Concentrating active and a + button" width="543">
</p>

- Click a label to turn it on (filled) or off.
- Click **＋** to type a new label (e.g. *Hasted*): it is added to `options` and switched on.
- `reset` works here too: `to: none` clears every label, `to: [Concentrating]` keeps only those listed.
- Changes can be undone like any other.
- `descriptions` (optional) gives a label a short text: **hover** it to read it, or on mobile **press and hold**
  it to show the text below the labels (tap the text to hide it). Labels with a description are dotted-underlined.
  Write one `Label: text` per line; quote labels that contain `:` (`"Hex: cursed": …`).
- Write `options` and `value` **in brackets** (`[a, b]`): lists written as `- item` lines are shown
  but can't be clicked, and a warning explains why.

The **D&D conditions** template (**Insert block…**) adds the 15 official conditions with a short description of each, in English or Italian.

### Typing a value

Click the number of a counter to type a value, then press **Enter** (**Esc** or clicking away cancels):

| You type | Result |
| -------- | ------ |
| `25`     | the value becomes 25 |
| `+8`     | adds 8 (healing) |
| `-17`    | subtracts 17 (damage) |
| `=-2`    | sets a negative value (needs `min: null`) |

Minimum and maximum are always respected. Anything else is refused and the field turns red.

### Resets

Give a counter a `reset` to bring it back to a starting point at the end of a rest, a session, a day…

````markdown
```ttrpgsk-counters
hp:     { value: 37, max: 44, reset: { on: long, to: max } }
slot_1: { type: track, max: 4, value: 3, reset: { on: long, to: min } }
second_wind: { type: track, max: 1, value: 1, reset: { on: short, to: min } }
fate:   { value: 1, reset: { on: session, to: 3 } }
grit:   { value: 2, reset: { on: [scene, episode, season], to: 0 } }
```
````

- `on` is the moment, and **you choose its name**: nothing is built in. Use the words of your game:
  `session`, `scene`, `episode`, `downtime`, `dawn`… The names in this page are only examples.
  **Reset…** lists exactly the names used in the open note.
- The only names with a special meaning are `short` and `long`, for D&D-style rests:
  **`long` also resets what resets on `short`.** Other names never reset each other.
- A counter can respond to several moments: list them in brackets, `on: [scene, episode, season]`.
  It goes back to the same `to` whichever of them you pick.
- `to` is where the value goes back: `max`, `min` or a number. Both fields are required;
  if one is missing, a warning appears under the counter.
- Counters with a reset show a small **↺** next to their name (hover it to see when and where it resets).

Run **TTRPG Sheet Kit: Reset…** from the command palette and pick the moment: every counter of the
open note with that reset goes back to its starting point at once. The command only appears in notes
that use `reset`. A notice lists what changed, with an **Undo** button.

### Undo

**TTRPG Sheet Kit: Undo last change** puts back the last change made by the plugin in the open note:
a click, a typed value or a whole reset. You can assign it a hotkey. It won't overwrite values you
changed by hand in the meantime. The history lives in memory and is cleared when Obsidian closes.

### Block options

| Option   | Values                                        |
| -------- | --------------------------------------------- |
| `label`  | block title                                   |
| `layout` | `vertical` (default) or `horizontal`          |
| `mod`    | `true` to show the modifier on every counter  |

`label`, `name`, `layout` and `mod` are reserved: don't use them as counter names.

````markdown
```ttrpgsk-counters
layout: horizontal
mod: true
STR: 10
DEX: 14
CON: 12
INT: 8
WIS: 13
CHA: 16
```
````

In the horizontal layout, counters wrap onto a new row when the page is too narrow.

### Several groups in one block

Each group has its own options and its counters under `items:`.

````markdown
```ttrpgsk-counters
coins:
  label: Coins
  layout: horizontal
  items:
    platinum: 0
    gold: 12
    silver: 30
abilities:
  label: Abilities
  mod: true
  items:
    str: { label: STR, value: 10 }
    int:
      label: INTELLIGENCE
      value: 13
```
````

## Columns callout

Put any Markdown (lists, text, links, `ttrpgsk-counters` blocks) in columns:

```markdown
> [!ttrpgsk-columns] Spells
> - Fireball
> - Magic missile
> - Shield
> - Invisibility
```

- `> [!ttrpgsk-columns|3]` three columns
- `> [!ttrpgsk-columns|plain]` no border or title
- `> [!ttrpgsk-columns|3 plain]` both

It also works with an embedded note, whose content is split across the columns:

```markdown
> [!ttrpgsk-columns|plain]
> ![[spells]]
```

On phones the callout falls back to a single column.

## Example sheet

The [`examples`](examples) folder contains a complete D&D 5e character,
[Elara Thornwood](examples/Elara%20Thornwood.md), that uses every feature of the plugin:
ability scores with modifiers, hit points with a maximum, death saves and spell slots as
tracks, grouped coins and ammunition, negative values, and an embedded spell list in columns.
Copy it into your vault together with
[Elara Thornwood - Spells](examples/Elara%20Thornwood%20-%20Spells.md) to try it.

The same sheet written in plain Markdown, without the plugin, is in
[Elara Thornwood (without plugin)](examples/Elara%20Thornwood%20(without%20plugin).md).

### Before and after

Same character, same data, same theme and window width.

<table>
  <tr>
    <th width="50%">Plain Markdown</th>
    <th width="50%">With TTRPG Sheet Kit</th>
  </tr>
  <tr>
    <td valign="top"><img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plain-01-header-abilities.jpg" alt="Header and ability scores in plain Markdown" width="100%"></td>
    <td valign="top"><img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plugin-01-header-abilities.jpg" alt="Header in two columns and ability scores with −/+ buttons" width="100%"></td>
  </tr>
  <tr>
    <td valign="top"><img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plain-02-health.jpg" alt="Health and spellcasting in plain Markdown" width="100%"><br><img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plain-03-inspiration-spellcasting.jpg" alt="Health and spellcasting in plain Markdown" width="100%"></td>
    <td valign="top"><img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plugin-02-health-spellcasting.jpg" alt="Hit point bar, death saves, conditions, spell slots and spell list with the plugin" width="100%"></td>
  </tr>
  <tr>
    <td valign="top"><img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plain-04-features-coins.jpg" alt="Features and coins in plain Markdown" width="100%"></td>
    <td valign="top"><img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plugin-03-features.jpg" alt="Features in two columns and uses as checkbox tracks" width="100%"></td>
  </tr>
  <tr>
    <td valign="top"><img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plain-05-equipment-progress.jpg" alt="Equipment and progress in plain Markdown" width="100%"></td>
    <td valign="top"><img src="https://raw.githubusercontent.com/progressify/ttrpg-sheet-kit/main/assets/plugin-04-equipment-progress.jpg" alt="Coins, ammunition, items in three columns and progress counters" width="100%"></td>
  </tr>
</table>

## Generate sheets with AI

[`llms.txt`](llms.txt) is a compact reference written for AI assistants (ChatGPT, Claude, …).
Paste it, or its link, into a conversation and ask for a character sheet: the assistant will
write Markdown that works with TTRPG Sheet Kit.

## Good to know

- Values live inside the `ttrpgsk-counters` block in your note, not in a database: you can edit them by hand at any time.
- To edit a block's YAML in Live Preview, hover it and click the `</>` button in the top-right corner.
- If two devices edit the same counter at the same time, your sync service resolves it like any other text change.

## Feedback and feature requests

I'd love to hear how you use TTRPG Sheet Kit at your table.

- **Missing a feature?** Need something for your game system, a new layout, a new kind of tracker?
  [Open a feature request](https://github.com/progressify/ttrpg-sheet-kit/issues/new?template=feature_request.yml).
- **Found a bug?** [Open an issue](https://github.com/progressify/ttrpg-sheet-kit/issues/new?template=bug_report.yml)
  with a copy of the block that misbehaves and, if you can, a screenshot.
- **Just want to share feedback** on the current features, good or bad? [Leave some feedback](https://github.com/progressify/ttrpg-sheet-kit/issues/new?template=feedback.yml):
  every comment helps decide what to improve next.

## Development

The plugin is plain JavaScript: the source is `src/plugin.js`, and `npm run build` copies it to `main.js`. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, conventions and pull requests.

```bash
npm install
npm run build
npm test
npm run lint
```

To release: bump `version` in `manifest.json`, `package.json` and `versions.json`,
then push a tag with the same version (e.g. `0.2.0`, no `v`). The GitHub workflow
runs the tests and the linter, builds `main.js` and creates a draft release with `main.js`, `manifest.json` and `styles.css`.

## License

[MIT](LICENSE) © Progressify
