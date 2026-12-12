# One registered entry point

Keep this package's `SKILL.md`, `agents/`, `scripts/`, `references/`, `assets/` and `resources/` together. A copy of this directory works independently of the repository and of sibling skill directories. Node.js 20 or later runs the list, routing and JavaScript technique helpers. Renderer, media-inspection and delivery dependencies are determined by the selected workflow; they are not installed implicitly.

Only the director has a registered `SKILL.md` inside this package. Its offline library lives under `resources/techniques/<id>/`. Each technique has `REFERENCE.md`, its own helper scripts, linked references and neutral assets. Bundled instructions omit agent registration metadata. The library files are available on disk without adding every technique to the host's global skill list or loading every instruction into the model's context.

## Find a reference

The notes in the [topic index](index.md) are readable without a production plan or a routing step. These commands run from the installed package and work offline.

```bash
node scripts/list-skills.mjs --find 角色表演
node scripts/list-skills.mjs --find moving-support
node scripts/list-skills.mjs
```

`--find` matches part of a technique ID, name, tag, goal or style alias. Case, hyphens, spaces and underscores are interchangeable. A miss returns `[]`. Each match includes its status and entry path. The command without arguments retains the full JSON list with descriptions, tags and routing data. For a structured project, [route-skills.mjs](routing.md) can also check declared assets against a brief.

A technique's relative links and scripts resolve from its entry directory (`package_root` in the full list). A bundled entry ends in `REFERENCE.md`. A separately installed sibling has its own `SKILL.md`.

| Resolver result | Meaning |
| --- | --- |
| `installed`, `source: sibling` | Exactly one matching child is installed in the same skills root; use it. |
| `bundled`, `source: bundled` | No matching sibling exists; use this package's local resource copy. |
| `ambiguous` | Multiple siblings declare the same name; resolve that conflict before selection. The bundle does not conceal it. |
| `invalid-bundle` | A required resource is missing or differs from its recorded digest; restore or reinstall the complete package. |
| `missing` | Neither a matching sibling nor a bundled resource is available. |

The compatibility field `installed: true` means the technique can be loaded; `status` and `source` distinguish a registered sibling from a bundled reference. The resolver reads catalog-named or host-renamed `skill-*` siblings, does not scan disabled nested directories, and reports duplicate names. Explicitly excluded IDs remain excluded regardless of resource source. No network access is needed for discovery, routing or reading the library.

## Maintain the resource library

Edit the authoring packages at repository `skills/<id>/`, not the generated `resources/techniques/` copies. Register additions in the root catalog. Run the catalog synchronization and `node tools/sync-master-resources.mjs` in the repository, then `node tools/sync-master-resources.mjs --check` and the routing tests. This reproduces the reference copies, rewrites local instruction links, preserves script and asset paths, and records per-file content digests. A catalog mismatch or altered bundled file must remain visible.

The digest detects incomplete or inconsistent copies; it is not a signature or proof that externally obtained code is trustworthy. A bundle update comes from the same repository revision as its catalog. Installing or updating the director does not grant permission to publish a film, change unrelated global skills or create external accounts.
