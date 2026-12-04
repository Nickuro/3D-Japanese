# FND-001 compatibility probe

On 2026-12-01 the Nuxt game shell loaded a client-only Babylon scene in installed Chrome, driven by Playwright. A half-metre, 1 kg cube started with its bottom 1 m above the floor. Under Havok gravity its centre settled within 1 mm of the expected 0.25 m height over three samples. Chrome reported an Intel Iris Xe D3D11-backed WebGL 2 context and served the binary with the WASM MIME type. The page emitted zero uncaught exceptions.

| Component | Tested version |
|---|---|
| Windows Chrome | 158.0.8127.38 |
| Node / pnpm | 24.22.3 / 11.25.0 |
| Nuxt / Vite / Vue | 4.7.0 / 8.4.0 / 3.5.46 |
| Babylon core / Havok | 9.38.0 / 1.3.14 |

The Nuxt and Havok packages declare MIT licensing. Babylon core declares Apache-2.0. Preserve their licence notices with distributions.

## Reproduction

Start the FND-001 game shell with `pnpm dev:game`. In another terminal run `node evidence/spike.mjs`. The probe waits for the dynamic body to approach the floor, samples its centre height at 250 ms intervals, checks asynchronous WASM loading and captures the frame. The measured viewport was 1024 × 640. This automated spike covers desktop Chrome and the development server.

[Observed samples and GPU](spike-chrome.json) · [Captured frame](spike-chrome.png) · [Runner](spike.mjs)

### Direct Edge observation

The coordinator opened the game in desktop Edge and inspected the live canvas. The cube was visible above the floor at a displayed centre height of 0.984 m. The status then reached 0.249 m. This observation covers the foundation probe only.
