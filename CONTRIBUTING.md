# Contributing to AniMulator

Thanks for wanting to contribute to AniMulator!

## Local Setup

1. Clone the repository.
2. Install the extension into Adobe CEP:
   - **Windows (PowerShell):** `.\scripts\install.ps1`
   - **macOS:** Double-click `scripts/Install-macOS.command`
3. Restart After Effects and open **Window -> Extensions -> AniMulator**.

## Compatibility Rules (Important)

AniMulator supports **After Effects 2020 (CEP 9)** through **After Effects 2026+ (CEP 12)**. Please keep these constraints in mind when editing code:

- **Panel JS (`panel/js/`):** Must run in **Chromium 61** and **Node 8.6.0** (AE 2020):
  - Avoid optional chaining (`?.`), nullish coalescing (`??`), class fields, and `fs.mkdirSync(..., { recursive: true })` (use `AniMulatorStorage.mkdirp()`).
  - Use `url.parse()` + single options object with `http.get` / `https.get` (Node 8 does not support the 3-argument signature).
- **Panel CSS (`panel/css/`):** Avoid CSS `gap` on flex containers and `inset` (not supported in Chromium 61). Use margins and `top`/`right`/`bottom`/`left`.
- **ExtendScript (`jsx/main.jsx`):** Strict **ES3** only (`var`, no `let`/`const`, no arrow functions, no template literals).

## Building Packages

```bash
npm install
npm run package
```

## Legal Note

Never commit copyrighted ROMs, ISOs, BIOS files, or decryption keys.
