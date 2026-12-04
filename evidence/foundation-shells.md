# FND-001 installation and shell verification

On 2026-12-01, `node evidence/spike-shells.mjs` exited 0 against the FND-001 tree. The runner copied source and pinned manifests to a fresh temporary directory, excluded installed dependencies and generated app artifacts, and used a populated package store. pnpm 11.25.0 resolved the frozen lockfile offline, reused all 457 packages, ran the approved esbuild postinstall and completed in 4.7 s.

The lockfile SHA-256 for this revision was `cd798aa18136075be461a0b8b4ca552b8fb2f40a0072fd9f7fd9dd536829a062`.

| Shell | Test port | HTTP result | Heading observed in Chrome |
|---|---|---|---|
| Game | 3210 | 200 | Physics compatibility spike |
| Editor | 3211 | 200 | World editor |
| Admin | 3212 | 200 | Content administration |

The runner closed the browser and servers and removed its temporary checkout. Nuxt emitted a CSS source-map option deprecation warning. All three shells loaded. The game compatibility report records the separate GPU and WASM observations.

[Shell runner](spike-shells.mjs) · [Observed shell results](spike-shells.json) · [Compatibility report](spike.md)
