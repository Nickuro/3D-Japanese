# GitHub Pages deployment

The game is built as a static Nuxt site and deployed by [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml).

## Repository setup

For `Nickuro/3D-Japanese`:

1. In GitHub, open **Settings → Pages**.
2. Set **Build and deployment → Source** to **GitHub Actions**.
3. Keep the default branch as `main`.

The workflow builds the game with the `/3D-Japanese/` base path, uploads `apps/game/.output/public`, and deploys it to:

<https://nickuro.github.io/3D-Japanese/>

Every push to `main` and manual workflow dispatch deploy the game. The deployment does not publish the editor or admin apps. To rename the repository, update `NUXT_APP_BASE_URL` in the workflow to the new project path.

## Local verification

Use the pinned Node.js and pnpm versions from [README.md](README.md), then run:

```powershell
$env:NUXT_APP_BASE_URL = '/3D-Japanese/'
pnpm --filter @room/game run build
```

The root `index.html` should reference `/3D-Japanese/_nuxt/` assets. Static resources remain at the artifact root (`fixtures/`, `worlds/`, `packs/`, and `pronunciation/`); GitHub Pages serves them under the repository path.
