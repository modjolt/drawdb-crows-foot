# drawdb-io/drawdb: Draw drawDB relationships in crow's foot notation

_In the author's words:_ drawDB issue #301 '[FEATURE] Crow's foot option' (Crow's-foot notation for the 'many' side of a relationship): a View menu setting, saved like drawDB's other settings, that draws relationship ends in crow's foot notation (many = three prongs, one = bar, optional = circle, from the relationship's cardinality and the foreign key column's nullability) instead of the 1/n labels; off by default, and with it off the diagram looks exactly as before.

## What it does

**Benefit:** drawDB can draw relationships in **crow's foot notation**, the notation most database courses and ER tools use, instead of its round "1" / "n" labels. Turn it on in **View > Crow's foot notation**; it is saved with drawDB's other settings, so it is still on after a reload. Turn it off and the diagram is drawn exactly as in stock drawDB. It is off by default.

Each end of a relationship line gets the usual marks, worked out from the relationship's cardinality and the foreign key column:

- **many**: three prongs fanning out to the table (the side that holds the foreign key);
- **one**: a bar across the line;
- **exactly one** (two bars): on the referenced table when the foreign key column is `NOT NULL`;
- **zero or one** (circle and bar): on the referenced table when the foreign key column may be null, and on the foreign key side of a one-to-one;
- **zero or many** (circle and prongs): on the "many" side.

The marks take the line's colour, follow **View > Show cardinality** (off hides them, as it hides the labels), and are part of the image exports (**File > Export as**; SVG is checked).

Answers [drawdb-io/drawdb#301 "[FEATURE] Crow's foot option"](https://github.com/drawdb-io/drawdb/issues/301) (also asked in [#142](https://github.com/drawdb-io/drawdb/issues/142)). The upstream work toward this is [PR #334](https://github.com/drawdb-io/drawdb/pull/334) (see Credits).

![Crow's foot notation on: one-to-one, one-to-many and many-to-one relationships, with a nullable foreign key (orders.coupon_id)](images/crows-foot-on.png)

![Close-up of the marks](images/close-up.png)

![The setting in the View menu](images/view-menu-setting.png)

- **Verified on:** drawDB **v1.9.0** (commit `a249c7fb730c`), Node 22.22.1.
- **Default unchanged:** with the setting off, the relationships and the SVG export are the same as stock v1.9.0.

**Checks** (headless Chrome against the built app; the diagram is made the documented way: *Editor > PostgreSQL > Continue > DBML*, a `.dbml` file chosen in the upload box, *Import*). The diagram has a one-to-one (`profiles.user_id - users.id`, not null), two many-to-one (`orders.user_id`, not null; `orders.coupon_id`, nullable) and a one-to-many written the other way round (`users.id < invoices.user_id`):

- `crows-foot-drawn` (proof, fails without the mod: there is no such setting in the View menu): turning on *View > Crow's foot notation* draws all 8 relationship ends correctly. This is measured from the drawn SVG geometry near each end: prongs that meet on the line and fan out to the table edge, bars across the line, circles on the line and their order. No 1/n labels are left. The app's own *Export as > SVG* has the same marks. After a reload the toggle is still on and every end is measured again. Turning it off gives relationship markup identical to stock v1.9.0.
- `default-unchanged` (guard): with default settings, the markup of all 4 relationships, and the relationships, size and line/circle counts of the SVG export, equal what stock v1.9.0 produced with the same script (`checks/stock-relationships.json`; two recordings were identical).
- The app's own checks: drawDB has no test suite; its CI runs eslint and `vite build`. `modjolt test` (eslint over the whole app, `--max-warnings 0`) passes on untouched v1.9.0 and with the mod, and the build succeeds. `prettier --check` is clean on the touched files.

**Limits**

- Relationships on several columns (composite foreign keys) keep the 1/n labels.
- The foreign key side always shows a minimum of zero (circle), because a schema cannot require a row to be referenced. drawDB has no field for "at least one", so "one or many" is never drawn.
- The marks sit at the table edge. When two tables are very close, the line's first bend can run through the marks.
- IDEF1X and min/max "(1,*)" labels, which #301 and PR #334 also mention, are not part of this mod.
- The setting's name is in English in every language; other languages fall back to English for this one item.
- The small diagram drawn on the landing page still uses the labels.
- Checked in light mode. Dark mode (the circle is filled with the dark background) and PNG/JPEG export were read in the code only.

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export crows-foot --url <its GitHub address, pinned to a commit>`)._

## What changes

- `src/components/EditorCanvas/Relationship.jsx`
- `src/components/EditorHeader/ControlPanel.jsx`
- `src/context/SettingsContext.jsx`
- `src/i18n/locales/en.js`

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/drawdb-io/drawdb.git |
| Base / mod version | v1.9.0 (`a249c7fb730c`) / mod `13ffe27a01be` |
| Last tested | VERIFIED on v1.9.0 · darwin-arm64 · Node 22.22.1 · 2026-12-12 |
| Behavioral checks | `crows-foot-drawn` (fail without the mod, pass with it); guards: `default-unchanged` (must not change) |
| Application regression coverage | `modjolt test` run by the author on 2026-12-12: drawDB has no test suite, so the recorded test command is its CI lint (`eslint . --max-warnings 0`), which passes on untouched v1.9.0 and with the mod; `vite build` also succeeds |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts). The app then runs with your own rights |
| Dependencies | none |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep crows-foot as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update drawdb-io/drawdb or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays.

## Credits and license

- drawDB is made by the drawDB authors and contributors (1ilit and others), AGPL-3.0. The request is #301 by Patricio2002 (the earlier #142 is by thngz).
- Prior work: [PR #334](https://github.com/drawdb-io/drawdb/pull/334) "Adding Crow's Foot and IDEF1X notation for diagrams" by Francisco Galindo (Francisco-Galindo), with commits by Patricio2002 and HansMarcus01. It adds both crow's foot and IDEF1X as a notation setting. It has been open since 2025-01, with changes requested by the maintainer, untouched since 2025-06 and in conflict with today's code. That PR is the upstream path for this feature. This mod is a smaller, separate implementation for v1.9.0 (crow's foot only, with optional/mandatory from nullability), meant as a stop-gap. No code was copied from the PR.
- Upstream: [drawdb-io/drawdb](https://github.com/drawdb-io/drawdb.git), AGPL-3.0; its notice: [UPSTREAM-LICENSE](UPSTREAM-LICENSE). The code change is a modification of drawdb-io/drawdb and is shared under its licence.
- This mod: ModJolt
- Independent mod, not endorsed by the drawdb-io/drawdb project. Made with ModJolt (this line may be removed; licence notices stay).
