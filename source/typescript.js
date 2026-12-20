import {transform} from "sucrase";

// This worker runs after runner.js, so transformed code stays inside QuickJS.
const evaluate=self.onmessage;
self.onmessage=event=>{
  const {id,code}=event.data;
  try{
    const js=transform(code,{transforms:["typescript"],disableESTransforms:true}).code;
    return evaluate({data:{id,code:js}});
  }catch(e){self.postMessage({id,error:String(e).slice(0,1000)});}
};
