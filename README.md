# drawDB: crow's foot notation

> **Official ModJolt catalog mod.**

Crow's foot marks (one, many, zero) on relationship ends in [drawDB](https://github.com/drawdb-io/drawdb) **v1.9.0**, switched on from View > Crow's foot notation.

![Crow's foot marks on drawDB relationships](images/close-up.png)

## Try this mod

**Where it works** (ModJolt 0.4.0-rc.3, adding this mod as someone else's code):

| System | This mod | How we know |
|---|---|---|
| macOS (Apple silicon) | Not supported in 0.4.0-rc.3 | Its checks drive a browser, and on macOS ModJolt starts no browser for someone else's code. After your approval the import stops with the reason; `modjolt abort` leaves the mod out. |
| Linux | Known issue | Its guard compares drawing coordinates recorded on a Mac, so it fails on stock drawDB in a Debian 13 VM (fonts differ). |

Build notes: Node.js 22. Builds the app before its checks.

For Linux: paste this into Claude Code on a Linux machine. Expect it to stop: its guard compares drawing coordinates recorded on a Mac, so it fails on stock drawDB in a Debian 13 VM (fonts differ). Browser checks of someone else's mods are verified on Linux only in the maintainers' virtual machines. On a Mac it stops after your approval (see above).

```text
Give me drawdb-io/drawdb with this exact mod: https://github.com/modjolt/drawdb-crows-foot/tree/deb16131578d499e7aed98a25b26c1ec64984182/crows-foot and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.4.0-rc.3 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is 0157dd5af28eb511f6777d3ef3fb35b0e6e86d9928a8ddb3c059999b18410053. Use a fresh copy of the drawDB version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `deb16131578d499e7aed98a25b26c1ec64984182`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on macOS (Apple silicon) or Linux ([see PLATFORMS](https://github.com/modjolt/modjolt/blob/main/docs/PLATFORMS.md)), Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), on Linux also bubblewrap and Chromium from the distribution (not a snap), and a few GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** A View > Crow's foot notation toggle (off by default, saved with drawDB's settings). Relationship ends get crow's foot marks instead of the 1/n labels: three prongs for many, a bar for one, a circle for zero; optional vs mandatory comes from the foreign key column's NOT NULL. The marks are in the image export. With it off, the diagram is exactly as stock v1.9.0. Multi-column foreign keys keep the labels; no IDEF1X; verified on v1.9.0 only. It changes your own local copy of drawDB, not drawdb.app. The upstream path is [drawdb#334](https://github.com/drawdb-io/drawdb/pull/334); it answers [drawdb#301](https://github.com/drawdb-io/drawdb/issues/301).

**[What it changes, its checks and evidence →](crows-foot/README.md)** · **Did it work for you? [Tell us](https://github.com/modjolt/modjolt/issues/new?template=it-worked.yml&title=Worked%3A%20modjolt/drawdb-crows-foot%20on%20%3Csystem%3E)** (two minutes, optional) · Problems with this mod: open an issue here (no tokens, private schemas or credentials). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by the drawDB project. The code change is a modification of drawDB and is licensed AGPL-3.0 like drawDB ([UPSTREAM-LICENSE](crows-foot/UPSTREAM-LICENSE)); this repository's own checks and docs are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of drawDB, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*
