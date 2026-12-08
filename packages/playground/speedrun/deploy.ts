import { spawn } from "node:child_process";
import { access, copyFile, cp, mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const speedrun = dirname(fileURLToPath(import.meta.url));
const playground = dirname(speedrun);
const files = [
  "index.html",
  "favicon.ico",
  "presets.js",
  "checker-worker.js",
  "ts-eval-worker.js",
  "run.browser.js",
  "data/doom-keys.cfg.ts.gz",
  "data/lib.json",
  "data/menu-boot.json",
  "tsgo/tsgo.js",
  "tsgo/tsgo-doom.js",
  "tsgo/wasm_exec.js",
  "tsgo/ts7.wasm.gz",
  "tsgo/tsgo-doom.wasm.gz",
  "tsrs/browser.js",
  "tsrs/core.js",
  "tsrs/tsrs.wasm",
  "recordings/doom-speedrun.7427-frames.webm",
  "recordings/ts7.1-tas.mp4",
  "recordings/tsrs-tas.mp4",
  "recordings/ts7.1-e1m1.mp4",
  "recordings/doom-sfx.json",
  "recordings/e1m1.m4a",
];

for (const file of files) {
  try {
    await access(join(speedrun, file));
  } catch (error) {
    throw new Error(`Missing speedrun asset: ${file}. See speedrun/README.md.`, { cause: error });
  }
}

const temp = await mkdtemp(join(tmpdir(), "doom-speedrun-deploy-"));
try {
  const publicDir = join(temp, "public");
  await mkdir(publicDir);
  for (const file of files) {
    const destination = join(publicDir, file);
    await mkdir(dirname(destination), { recursive: true });
    await copyFile(join(speedrun, file), destination);
  }
  await mkdir(join(publicDir, "monaco"));
  await cp(join(playground, "node_modules/monaco-editor/min/vs"), join(publicDir, "monaco/vs"), { recursive: true });
  for (const file of ["cloudflare.config.ts", "vite.config.ts", "video-worker.ts"]) {
    await copyFile(join(speedrun, file), join(temp, file));
  }
  await copyFile(join(playground, "package.json"), join(temp, "package.json"));
  await symlink(join(playground, "node_modules"), join(temp, "node_modules"), "junction");

  const path = [
    process.env.PATH,
    process.env.PNPM_HOME,
    join(homedir(), ".local/share/pnpm/bin"),
    join(homedir(), ".local/share/pnpm"),
  ].filter(Boolean).join(delimiter);
  await new Promise<void>((resolve, reject) => {
    const child = spawn("cf", ["deploy", "--no-provision", ...process.argv.slice(2)], {
      cwd: temp,
      env: { ...process.env, PATH: path },
      stdio: "inherit",
    });
    child.on("error", reject);
    child.on("close", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`cf deploy failed: ${signal ?? `exit ${code}`}`));
    });
  });
} finally {
  await rm(temp, { recursive: true, force: true });
}
