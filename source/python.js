import {loadMicroPython} from "@micropython/micropython-webassembly-pyscript";
import wasm from "@micropython/micropython-webassembly-pyscript/micropython.wasm";

// The WebAssembly port takes a URL. Serve its bundled binary in memory.
self.fetch=async url=>{
  if(url!=="micropython.wasm")throw Error("Offline");
  return new Response(wasm,{headers:{"Content-Type":"application/wasm"}});
};
self.onmessage=async({data:{id,code}})=>{
  const logs=[],pixels=Array(1024).fill(null);
  const write=line=>{if(logs.length<100)logs.push(line.slice(0,1000));};
  const pixel=(x,y,color)=>{
    if(!Number.isFinite(x)||!Number.isFinite(y)||typeof color!=="string")return;
    if(x>=0&&y>=0&&x<32&&y<32)pixels[Math.floor(y)*32+Math.floor(x)]=color.slice(0,48);
  };
  let error;
  try{
    const mp=await loadMicroPython({url:"micropython.wasm",heapsize:4*1024*1024,
      stdout:write,stderr:write,stdin:()=>null});
    mp.registerJsModule("screen",{pixel});
    mp.runPython("from screen import pixel");
    mp.runPython(code);
  }catch(e){error=String(e).slice(-1800);}
  self.postMessage({id,logs,pixels,error});
};
