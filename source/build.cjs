const fs = require("node:fs");
const path = require("node:path");
const esbuild = require("esbuild");
const root = path.resolve(__dirname, "..");
function bundle(entry, options={}) {
  return esbuild.buildSync({
    absWorkingDir: root,
    entryPoints: ["source/" + entry + ".js"],
    loader: {".svg":"dataurl",".wasm":"binary"},
    bundle: true, format: "iife", write: false, target: "es2020", minify: true,
    nodePaths: require.resolve.paths("esbuild"),
    ...options
  }).outputFiles[0].text;
}

const entries=process.argv.slice(2);
for(const name of entries.length?entries:["scene","runner","typescript","python","lua","sql"]){
  const output=path.join(root,"assets",name+".min.js");
  if(name==="scene"){
    fs.writeFileSync(output,bundle("scene").replace(/[ \t]+$/gm,"").replace(/^ +(?=\t)/gm,""));
    continue;
  }
  const opts={external:["node:*","fs","path","crypto","url","readline"]};
  if(name==="lua")opts.define={process:"undefined","process.env.FENGARICONF":"undefined"};
  if(name==="python")Object.assign(opts,{format:"esm",target:"es2022",define:{"import.meta.url":"self.location.href"},banner:{js:"(async()=>{"},footer:{js:"})().catch(err=>{throw err});"}});
  const worker=bundle(name,opts);
  fs.writeFileSync(output,"window.drainEngines["+JSON.stringify(name)+"]="+JSON.stringify(worker)+";\n");
}
