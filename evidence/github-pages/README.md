# GitHub Pages deployment evidence

## Result

The game is live at <https://nickuro.github.io/3D-Japanese/>. GitHub Pages is configured to use **GitHub Actions**. The successful [Deploy to GitHub Pages run #2](https://github.com/Nickuro/3D-Japanese/actions/runs/47249647997) deployed commit `06b2704d03d28ee6dee8caaed3f46088f0734f23`.

The previous branch-based Pages run, [run #1](https://github.com/Nickuro/3D-Japanese/actions/runs/47241071325), succeeded but published only Jekyll's stylesheet and no `index.html`; the requested URL therefore returned 404. Switching Pages to Actions and publishing the game artifact corrected the cause.

## Verification

- Local static build: `$env:NUXT_APP_BASE_URL='/3D-Japanese/'; pnpm --filter @room/game run build` completed and prerendered 11 routes. The root `index.html` referenced the repository-prefixed Nuxt assets, and all 219 referenced script and stylesheet URLs were present in the generated artifact.
- GitHub Actions build and deploy: both jobs succeeded in run #2.
- Live HTTP checks returned 200 for the home page, `fixtures/manifest.json`, `worlds/tea-study-v1.json`, `packs/ja-fixture-1.json`, `pronunciation/catalog.json`, and all 219 referenced Nuxt script and stylesheet URLs.
- Browser check of `/3D-Japanese/`: the workshop reached “Workshop ready”.
- Browser check of `/3D-Japanese/assets/`: the registry displayed “References verified”.
- Browser check of `/3D-Japanese/study/`: the Japanese pack loaded `マグカップ` and its English gloss.
- Browser check of <https://nickuro.github.io/3D-Japanese/?world=tea-study@2>: the pinned tea study reached “Workshop ready”.

The local shell used Node `v26.14.0` and pnpm `11.25.0`; pnpm printed the repository's existing Node `24.22.x` engine warning. GitHub Actions used the pinned Node `24.22.3`.

## Separate CI result

The independent [Milestone checks run #2](https://github.com/Nickuro/3D-Japanese/actions/runs/47249648009) remains red in the pre-existing Vitest suite: `tests/structure.test.ts` cannot load `apps/editor/.nuxt/tsconfig.app.json` on a clean checkout before Nuxt type generation. This does not block the Pages workflow; its build and deploy both passed. No backlog ticket status was changed.

## Published snapshot

The remote `main` branch initially contained only `.gitignore`, while local `main` had unrelated history. The deployed snapshot preserves the existing remote commit and publishes the committed project source without `Influent.zip` (105,230,606 bytes), which exceeds GitHub's 100 MiB file limit. Uncommitted local changes were not included.
