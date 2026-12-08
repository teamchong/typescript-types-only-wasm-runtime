# Speedrun deployment

Install workspace dependencies with `pnpm install`, install and authenticate the
Cloudflare CLI (`cf`), then run from the repository root:

```sh
pnpm deploy:speedrun --dry-run
pnpm deploy:speedrun
```

The CLI requires a supported Node version (currently 22.23+, 24.22+, or
26.12+). Set `CLOUDFLARE_ACCOUNT_ID` when the CLI has access to multiple
accounts. The configured Worker serves `doom.michigantypescript.com`; only
recording requests run the Worker, for byte-range support.

The generated browser assets are gitignored and must be retained or restored
before deploying: `run.browser.js`, `data/`, `tsrs/`, the two compressed
`tsgo/*.wasm.gz` files, and `recordings/`. They were restored locally from the
temporary deployment at `https://doom.teamchong.net/`. Back them up separately;
a fresh checkout does not contain them. The script validates its required files,
stages only public assets in a temporary directory, and removes that directory
after deployment. Monaco is copied from the installed `monaco-editor` package.
