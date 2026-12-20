"use strict";
(() => {
  const panel = document.querySelector("#studio");
  const code = panel.querySelector("#code");
  const live = panel.querySelector("#live");
  const example = panel.querySelector("#example");
  const reset = panel.querySelector("#reset");
  const undo = panel.querySelector("#undo");
  const run = panel.querySelector("#run");
  const output = panel.querySelector("#output");
  const log = panel.querySelector("#log");
  const gutter = panel.querySelector(".gutter");
  const ctx=output.getContext("2d");
  const t = window.drainText;

  const examples = {
    heart: `const color = "#ff659a";
const heart = [
  "01100110",
  "11111111",
  "11111111",
  "01111110",
  "00111100",
  "00011000"
];

heart.forEach((row, y) => {
  [...row].forEach((bit, x) => {
    if (bit === "1") {
      pixel(12 + x, 13 + y, color);
    }
  });
});

console.log("Hello, drain!");`,
    cat: `const cat = [
  "#.........#",
  "##.......##",
  "###########",
  "###########",
  "##o#####o##",
  "##o#####o##",
  "#####x#####",
  ".#########."
];

const fur = "#c0aaff";
const eyes = "#ffd358";

cat.forEach((row, y) => {
  [...row].forEach((c, x) => {
    if (c === ".") return;
    const ink = c === "#" ? fur
      : c === "o" ? eyes : "#ff72aa";
    pixel(x + 10, y + 12, ink);
  });
});

console.log("=^..^=");`,
    rainbow: `const colors = [
  "#ff6d9d", "#ff934c", "#ffe571",
  "#71ffc4", "#88bfff", "#cd95ff"
];

for (let x = 0; x < 32; x++) {
  const y = 13 + 5 * Math.sin(x / 4);

  colors.forEach((color, i) => {
    pixel(x, y + i, color);
  });
}

console.log(colors.length + " colors");`
  };
  const drafts={...examples};
  let active="heart", beforeReset, runner, loader, delay, watchdog, serial=0;
  code.value=examples.heart;
  function refreshNumbers(){
    gutter.textContent=Array.from({length:code.value.split("\n").length},(_,i)=>i+1).join("\n");
    gutter.scrollTop=code.scrollTop;
  }
  code.addEventListener("scroll",()=>gutter.scrollTop=code.scrollTop);
  function engine(){
    if(!loader){
      loader=new Promise((resolve,reject)=>{
        const script=document.createElement("script");
        script.src="assets/runner.min.js?v=crt2";
        script.onload=()=>resolve(URL.createObjectURL(new Blob([window.drainWorker],{type:"text/javascript"})));
        script.onerror=()=>{loader=null;reject(new Error("load"));};
        document.head.appendChild(script);
      });
    }
    return loader;
  }
  function stop(){
    ++serial;
    clearTimeout(delay);
    clearTimeout(watchdog);
    if(runner)runner.terminate();
    runner=null;
    panel.removeAttribute("aria-busy");
  }
  function result(data){
    const failure=data.unavailable?t("unavailable"):data.timeout?t("timeout"):data.error;
    log.classList.toggle("failure",Boolean(failure));
    log.textContent=failure?t("error")+" · "+failure:data.logs.join("\n")||t("empty");
    log.scrollTop=0;
    ctx.clearRect(0,0,32,32);
    if(!failure){
      data.pixels.forEach((ink,i)=>{
        if(ink===null)return;
        ctx.fillStyle="#b49aff";
        ctx.fillStyle=ink;
        ctx.fillRect(i%32,Math.floor(i/32),1,1);
      });
    }
    window.dispatchEvent(new CustomEvent("drain-preview",{detail:output}));
    stop();
  }
  async function execute(){
    stop();
    const id=serial;
    panel.setAttribute("aria-busy","true");
    try {
      const url=await engine();
      if(serial!==id||!panel.open)return;
      runner=new Worker(url);
      watchdog=setTimeout(()=>result({timeout:true}),2200);
      runner.onmessage=({data})=>{if(data.id===serial)result(data);};
      runner.onerror=e=>{
        e.preventDefault();
        if(id===serial)result({error:t("unavailable")});
      };
      runner.postMessage({id,code:code.value});
    }catch{
      if(id===serial)result({error:t("unavailable")});
    }
  }
  function update(){
    drafts[active]=code.value;
    refreshNumbers();
    stop();
    if(live.checked)delay=setTimeout(execute,280);
  }
  code.addEventListener("input",()=>{undo.hidden=true;update();});
  code.addEventListener("keydown",event=>{
    if(event.key==="Enter"&&(event.ctrlKey||event.metaKey)){
      event.preventDefault();
      execute();
    }
  });
  run.onclick=execute;
  live.onchange=()=>{if(live.checked)execute();else stop();};
  function showDraft(value){
    drafts[active]=value;
    code.value=value;
    code.scrollTop=code.scrollLeft=0;
    refreshNumbers();
    if(live.checked)execute();
    else {stop();ctx.clearRect(0,0,32,32);log.textContent="";}
  }
  example.onchange=()=>{
    active=example.value;
    undo.hidden=true;
    showDraft(drafts[active]);
  };
  reset.onclick=()=>{
    if(code.value===examples[active])return;
    beforeReset=code.value;
    undo.hidden=false;
    showDraft(examples[active]);
  };
  undo.onclick=()=>{undo.hidden=true;showDraft(beforeReset);};
  function openEditor(){
    if(panel.open)return;
    panel.showModal();
    panel.scrollTop=0;
    refreshNumbers();
    if(live.checked)execute();
    if(!matchMedia("(pointer:coarse)").matches)code.focus({preventScroll:true});
  }
  window.addEventListener("drain-edit",openEditor);
  const still=document.querySelector(".still");
  still.addEventListener("click",openEditor);
  still.addEventListener("keydown",event=>{
    if(event.key==="Enter"||event.key===" "){
      event.preventDefault();
      openEditor();
    }
  });
  panel.querySelector("#leave").onclick=()=>panel.close();
  panel.addEventListener("click",event=>{if(event.target===panel)panel.close();});
  panel.addEventListener("close",()=>{
    stop();
    window.dispatchEvent(new CustomEvent("drain-preview",{detail:null}));
  });
})();
