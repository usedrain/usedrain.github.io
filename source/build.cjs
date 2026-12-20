const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");
const root = path.resolve(__dirname, "..");
function bundle(entry, loader) {
  return esbuild.buildSync({
    absWorkingDir: root,
    entryPoints: ["source/" + entry], loader,
    bundle: true, format: "iife", write: false, target: "es2020", minify: true,
    nodePaths: require.resolve.paths("esbuild"),
  }).outputFiles[0].text;
}

const scene = bundle("scene.js", {".webp":"dataurl"});
fs.writeFileSync(path.join(root,"assets/scene.min.js"), scene.replace(/[ \t]+$/gm,"").replace(/^ +(?=\t)/gm,""));
const worker = bundle("runner.js", {".wasm":"binary"});
fs.writeFileSync(path.join(root,"assets/runner.min.js"), "window.drainWorker=" + JSON.stringify(worker) + ";\n");
