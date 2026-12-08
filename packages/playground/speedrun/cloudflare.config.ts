export default {
  worker: {
    name: "doom-michigantypescript",
    compatibilityDate: "2026-12-01",
    domains: ["doom.michigantypescript.com"],
    entrypoint: "./video-worker.ts",
    assets: { runWorkerFirst: ["/recordings/*"] },
    env: { ASSETS: { type: "assets" } },
  },
};
