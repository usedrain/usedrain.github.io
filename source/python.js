import {loadMicroPython} from "@micropython/micropython-webassembly-pyscript";
import wasm from "@micropython/micropython-webassembly-pyscript/micropython.wasm";

// The WebAssembly port takes a URL. Serve its bundled binary in memory.
self.fetch=async url=>{
  if(url!=="micropython.wasm")throw Error("Offline");
  return new Response(wasm,{headers:{"Content-Type":"application/wasm"}});
};
self.onmessage=async({data:{id,code,inputs=[]}})=>{
  const logs=[],pixels=Array(1024).fill(null);
  const encoder=new TextEncoder(),decoder=new TextDecoder();
  const line=[];
  let prompt,inputIndex=0;
  const flush=()=>{
    if(logs.length<100)logs.push(decoder.decode(new Uint8Array(line)).slice(0,1000));
    line.length=0;
  };
  const write=bytes=>{
    if(prompt!==undefined)return;
    for(const byte of bytes){
      if(byte===10)flush();
      else if(line.length<4000)line.push(byte);
    }
  };
  const read=text=>{
    if(prompt!==undefined)return null;
    if(inputIndex>=inputs.length){
      prompt=text;
      return null;
    }
    const answer=String(inputs[inputIndex++]);
    write(encoder.encode(text+answer+"\n"));
    return answer;
  };
  const pixel=(x,y,color)=>{
    if(prompt!==undefined)return;
    if(!Number.isFinite(x)||!Number.isFinite(y)||typeof color!=="string")return;
    if(x>=0&&y>=0&&x<32&&y<32)pixels[Math.floor(y)*32+Math.floor(x)]=color.slice(0,48);
  };
  let error;
  try{
    const mp=await loadMicroPython({url:"micropython.wasm",heapsize:4*1024*1024,
      stdout:write,stderr:write,linebuffer:false,stdin:()=>null});
    mp.registerJsModule("screen",{pixel});
    mp.registerJsModule("_console",{read});
    mp.runPython(`from screen import pixel
import builtins
from _console import read as _read
def _make_input(read):
    def input(prompt=""):
        answer=read(str(prompt))
        if answer is None:
            raise SystemExit
        return answer
    return input
builtins.input=_make_input(_read)
del builtins, _make_input, _read`);
    mp.runPython(code);
  }catch(e){if(prompt===undefined)error=String(e).slice(-1800);}
  if(line.length)flush();
  self.postMessage({id,logs,pixels,error,prompt});
};
