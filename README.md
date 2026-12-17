# AutoWiki Obsidian Plugin

Unified Obsidian plugin for AutoWiki workspace customizations. Each customization is built as an independent feature module that can be toggled on or off live in **Settings → AutoWiki**.

## Included features

- **Interleaved File Explorer sort (`interleaved-sort`)** — Patches the native File Explorer sort so files and folders interleave in one merged list (preserving all 6 native sort modes: alphabetical ±, modified ±, created ±). Makes Johnny Decimal IDs render in true numeric order (`46.01_PROJECT.md`, `46.02_linkedin-posts/`, `46.03_pilots/`). Cleanly restores default Obsidian sorting when disabled.

## Architecture

```
src/
├── main.ts                          # Thin AutoWikiPlugin orchestrator
├── settings-data.ts                 # Pure settings model + merge logic
├── settings-tab.ts                  # Obsidian Settings -> AutoWiki tab
└── features/
    ├── types.ts                     # PluginFeature contract & FeatureId union
    ├── manager.ts                   # Lifecycle manager (enable/disable/body CSS classes)
    ├── index.ts                     # Central feature registry
    └── interleaved-sort/            # First feature module
        ├── index.ts
        ├── comparator.ts
        └── types.ts
styles.css                           # Shared CSS (scope rules under body.autowiki-feature-<id>)
scripts/
├── deploy.mjs                       # Build-artifact copy into <vault>/.obsidian/plugins/autowiki/
└── version-bump.mjs                 # Keeps manifest.json and versions.json in sync
test/                                # Vitest unit tests
```

## Adding a new customization

1. **Register the ID:** Add a string literal to `FeatureId` in `src/features/types.ts`.
2. **Create the feature folder:** Add `src/features/<feature-name>/index.ts` implementing `PluginFeature`:
   - `registerCommands?(ctx)`: called once on plugin load. Use `checkCallback` gated on `ctx.isEnabled(this.id)` so commands hide when toggled off.
   - `enable(ctx)`: attach patches, DOM listeners, or workspace events (store `EventRef`s).
   - `disable(ctx)`: cleanly undo everything `enable()` set up (detach `EventRef`s with `ctx.app.workspace.offref(ref)` and restore any patches).
   - `renderSettings?(containerEl, ctx)`: optional feature-specific controls rendered under its toggle in **Settings → AutoWiki**.
3. **Register it:** Instantiate the feature in `createFeatures()` in `src/features/index.ts`.
4. **Add styles (optional):** Scope CSS selectors under `body.autowiki-feature-<id>` in `styles.css` so toggling the feature off removes its styling immediately.
5. **Test & deploy:** Add unit tests under `test/`, run `npm test`, and deploy with `npm run deploy`.

## Development & install

```bash
npm install
npm test
npm run build
```

### Deploy to a local vault

Configure your target vault once in `.env.local` (gitignored):

```bash
cp .env.example .env.local
# Edit .env.local to set OBSIDIAN_VAULT=/path/to/your/vault
```

Then deploy or run watch mode (which auto-copies `main.js`, `manifest.json`, and `styles.css` on every rebuild):

```bash
npm run deploy          # production build + copy to <vault>/.obsidian/plugins/autowiki/
npm run dev             # watch mode + auto-copy on every save
```

You can also pass the vault explicitly: `node scripts/deploy.mjs --vault /path/to/vault`.

In Obsidian: **Settings → Community plugins → enable AutoWiki**.

## Private API caveat (`interleaved-sort`)

Obsidian's File Explorer sort surface is not part of its documented public API. The `interleaved-sort` feature patches `FolderTreeItem.prototype.sort` (falling back to view-level sort methods). If a future Obsidian release changes that internal surface, run the **Interleaved sort: Diagnose File Explorer internals** command to inspect the new shape.

Developed against Obsidian desktop **1.12.4+** on macOS.

## License

MIT
