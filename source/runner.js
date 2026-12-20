import {newQuickJSWASMModuleFromVariant,newVariant} from "quickjs-emscripten-core";
import variant from "@jitl/quickjs-wasmfile-release-sync";
import binary from "@jitl/quickjs-wasmfile-release-sync/wasm";

self.onmessage=async({data:{id,code}})=>{
  let vm;
  try{
    // The blob worker has no base URL, even though its WASM bytes are embedded.
    const engine=await newQuickJSWASMModuleFromVariant(newVariant(variant,{
      wasmBinary:binary.buffer,wasmLocation:"emscripten-module.wasm"
    }));
    vm=engine.newContext();
  }catch{
    self.postMessage({id,unavailable:true});
    return;
  }
  const end=Date.now()+500;
  const logs=[],pixels=Array(32*32).fill(null);
  vm.runtime.setMemoryLimit(12*1024*1024);
  vm.runtime.setMaxStackSize(256*1024);
  vm.runtime.setInterruptHandler(()=>Date.now()>end);
  function bind(key,fn){
    const val=vm.newFunction(key,fn);
    vm.setProp(vm.global,key,val);
    val.dispose();
  }
  bind("__print",str=>{
    if(logs.length<100&&vm.typeof(str)==="string")logs.push(vm.getString(str).slice(0,1000));
  });
  bind("pixel",(x,y,colour)=>{
    if(!x||!y||!colour||vm.typeof(x)!=="number"||vm.typeof(y)!=="number"||vm.typeof(colour)!=="string")return;
    const px=Math.floor(vm.getNumber(x)),py=Math.floor(vm.getNumber(y));
    if(px>=0&&px<32&&py>=0&&py<32)pixels[32*py+px]=vm.getString(colour).slice(0,48);
  });
  const result={id,logs,pixels};
  try{
    vm.unwrapResult(vm.evalCode(`
      const console = { log(...args) {
        __print(args.map(value => {
          try { return value && typeof value === "object" ? JSON.stringify(value) : String(value); }
          catch { return String(value); }
        }).join(" ").slice(0,1000));
      }};
      console.warn = console.error = console.log;
      const print = console.log;
    `)).dispose();
    let evaluation=vm.evalCode(code,"drain.js");
    if(!evaluation.error){
      while(vm.runtime.hasPendingJob() && Date.now()<=end){
        const jobs=vm.runtime.executePendingJobs(32);
        if(jobs.error){
          evaluation.value.dispose();
          evaluation=jobs;
          break;
        }
      }
      if(!evaluation.error && vm.typeof(evaluation.value)==="object"){
        const state=vm.getPromiseState(evaluation.value);
        if(!state.notAPromise && state.type!=="pending"){
          evaluation.value.dispose();
          evaluation=state;
        }
      }
    }
    if(evaluation.error){
      const error=evaluation.error;
      try{
        const message=vm.getProp(error,"message");
        const name=vm.getProp(error,"name");
        result.error=vm.typeof(message)==="string"?vm.getString(message).slice(0,500):
          vm.typeof(error)==="string"?vm.getString(error).slice(0,500):"Error";
        if(vm.typeof(name)==="string")result.error=vm.getString(name).slice(0,80)+": "+result.error;
        name.dispose();message.dispose();
      }finally{error.dispose();}
    }else{
      const value=evaluation.value;
      if(!logs.length&&["number","boolean","string","bigint"].includes(vm.typeof(value)))logs.push(String(vm.dump(value)).slice(0,1000));
      value.dispose();
    }
  }catch{result.error="Error";}
  finally{
    if(Date.now()>end)result.timeout=true;
    vm.dispose();
  }
  self.postMessage(result);
};
