# drawDB: crow's foot notation

> **Archived (2026-12-14).** This mod is not installable today and is no longer in the ModJolt catalog. The repository stays public and read-only: its pinned link (commit `deb16131578d499e7aed98a25b26c1ec64984182`) and every earlier commit still resolve, and its licence and attribution are unchanged. The upstream request it answered is linked below.

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official ModJolt mod.** Not endorsed by the drawDB project.

**Not a Mac install.** On Linux there is a known issue: its guard compares drawing coordinates recorded on a Mac, so it fails on stock drawDB in a Debian 13 VM (fonts differ).

![Crow's foot marks on drawDB relationships](images/close-up.png)

Crow's foot marks (one, many, zero) on relationship ends in [drawDB](https://github.com/drawdb-io/drawdb) **v1.9.0**, switched on from View > Crow's foot notation.

## Install

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** On Linux, paste, and expect the known issue above. On a Mac, this does not produce a running app.

```text
Give me drawdb-io/drawdb with this exact mod: https://github.com/modjolt/drawdb-crows-foot/tree/deb16131578d499e7aed98a25b26c1ec64984182/crows-foot and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the drawdb version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `deb16131578d499e7aed98a25b26c1ec64984182`.

## What it does and does not do

A View > Crow's foot notation toggle (off by default, saved with drawDB's settings). Relationship ends get crow's foot marks instead of the 1/n labels: three prongs for many, a bar for one, a circle for zero; optional vs mandatory comes from the foreign key column's NOT NULL. The marks are in the image export. With it off, the diagram is exactly as stock v1.9.0. Multi-column foreign keys keep the labels; no IDEF1X; verified on v1.9.0 only. It changes your own local copy of drawDB, not drawdb.app. The upstream path is [drawdb#334](https://github.com/drawdb-io/drawdb/pull/334); it answers [drawdb#301](https://github.com/drawdb-io/drawdb/issues/301).

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Not supported. | Not recorded. Not run in the Mac Linux VM either. |
| Linux | Known issue: its guard compares drawing coordinates recorded on a Mac, so it fails on stock drawDB in a Debian 13 VM (fonts differ). | Not recorded. |

Checked with Node.js 22. Builds the app before its checks.

## Licence

Independent mod, not endorsed by the drawDB project. The code change is a modification of drawDB and is licensed AGPL-3.0 like drawDB ([UPSTREAM-LICENSE](crows-foot/UPSTREAM-LICENSE)); this repository's own checks and docs are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
