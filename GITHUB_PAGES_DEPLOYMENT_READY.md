# GitHub Pages deployment status

The game app (not the editor or admin) deploys from the `main` branch through GitHub Actions.

- Site: <https://nickuro.github.io/3D-Japanese/>
- Build workflow: [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml)
- Repository configuration and local verification: [GITHUB_PAGES_SETUP.md](GITHUB_PAGES_SETUP.md)

The Nuxt build uses `/3D-Japanese/` as its application base path. Runtime resource requests are prefixed with that path, while static files remain at the artifact root for GitHub Pages to serve.

See [deployment evidence](evidence/github-pages/README.md) for the exact revision, workflow result, and live URL checks.
