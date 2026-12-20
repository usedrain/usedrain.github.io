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
  const ctx=output.getContext("2d",{willReadFrequently:true});
  const t = window.drainText;

  const screen=window.drainScreen;
  const form=panel.querySelector("#console-input");
  const prompt=panel.querySelector("#prompt");
  const answer=panel.querySelector("#answer");
  let inputs=[], focusInput=false;
  function clearInput(){
    inputs=[];
    focusInput=false;
    form.hidden=true;
    answer.value="";
  }
  form.onsubmit=event=>{
    event.preventDefault();
    if(form.hidden||panel.hasAttribute("aria-busy"))return;
    inputs.push(answer.value);
    answer.value="";
    execute(true,true);
  };
  const programs=window.drainPrograms;
  const selector=panel.querySelector("#programming");
  const languageList=panel.querySelector("#program-options");
  const samples=panel.querySelector("#samples");
  const helper=panel.querySelector("#code-helper");
  const drafts=new Map(), selections=new Map(), loaders=new Map();
  const engines=window.drainEngines=Object.create(null);
  let language="js", active="heart", beforeReset, delay, watchdog, serial=0, cleanup;
  const key=()=>language+"-"+active;
  const original=()=>programs[language].samples[active];
  const remote=()=>language==="rs";
  const auto=()=>live.checked&&!remote();

  function refreshNumbers(){
    gutter.textContent=Array.from({length:code.value.split("\n").length},(_,i)=>i+1).join("\n");
    gutter.scrollTop=code.scrollTop;
  }
  code.addEventListener("scroll",()=>gutter.scrollTop=code.scrollTop);
  function engine(name){
    if(!loaders.has(name)){
      loaders.set(name,new Promise((resolve,reject)=>{
        const script=document.createElement("script");
        script.src="assets/"+name+".min.js?v=terminal4";
        script.onload=()=>engines[name]?resolve(engines[name]):script.onerror();
        script.onerror=()=>{loaders.delete(name);script.remove();reject(new Error("load"));};
        document.head.appendChild(script);
      }));
    }
    return loaders.get(name);
  }
  function stop(){
    ++serial;
    clearTimeout(delay);
    clearTimeout(watchdog);
    cleanup?.();
    cleanup=null;
    panel.removeAttribute("aria-busy");
    if(log.dataset.busy){log.textContent="";delete log.dataset.busy;}
  }
  function result(data){
    stop();
    const failure=data.unavailable?t("unavailable"):data.timeout?t("timeout"):data.error;
    log.classList.toggle("failure",Boolean(failure));
    const waiting=language==="py"&&!failure&&typeof data.prompt==="string";
    if(language==="py")helper.textContent=waiting||inputs.length
      ? t("inputHelp") : "MicroPython · "+t("local")+" · "+t("pixelHelp");
    const text=(data.logs||[]).join("\n");
    log.textContent=failure?[text,t("error")+" · "+failure].filter(Boolean).join("\n")
      :text||(waiting?"":t("printed"));
    form.hidden=!waiting;
    if(waiting){
      prompt.textContent=data.prompt.slice(0,512)||"›";
      answer.setAttribute("aria-label",data.prompt||t("value"));
      answer.placeholder=t("value");
      if(focusInput&&panel.open)answer.focus({preventScroll:true});
    }
    log.scrollTop=log.scrollHeight;
    ctx.clearRect(0,0,32,32);
    if(!failure&&Array.isArray(data.pixels)){
      data.pixels.slice(0,1024).forEach((ink,i)=>{
        if(typeof ink!=="string")return;
        ctx.fillStyle="#b49aff";
        ctx.fillStyle=ink.slice(0,48);
        ctx.fillRect(i%32,Math.floor(i/32),1,1);
      });
    }
    screen.draw();
  }

  // MicroPython has a JS bridge. Create its worker inside a fresh opaque
  // origin with network access disabled, and only pass back bounded output.
  function runPython(source,job,receive,fail){
    const frame=document.createElement("iframe");
    frame.hidden=true;
    frame.setAttribute("sandbox","allow-scripts");
    const channel=new MessageChannel();
    frame.srcdoc=`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'">
      <script>
      addEventListener("message",function init(e){
        if(e.source!==parent)return;
        removeEventListener("message",init);
        const port=e.ports[0];
        let worker;
        try{
          const url=URL.createObjectURL(new Blob([e.data.source],{type:"text/javascript"}));
          worker=new Worker(url);
          worker.onmessage=event=>{port.postMessage(event.data);worker.terminate();};
          worker.onerror=()=>port.postMessage(null);
          worker.postMessage(e.data.job);
        }catch{port.postMessage(null);}
      });
      </script>`;
    channel.port1.onmessage=e=>e.data?receive(e.data):fail();
    frame.onload=()=>frame.contentWindow.postMessage({source,job},"*",[channel.port2]);
    document.body.append(frame);
    return ()=>{channel.port1.close();frame.onload=null;frame.remove();};
  }

  async function runRust(job){
    const controller=new AbortController();
    cleanup=()=>controller.abort();
    watchdog=setTimeout(()=>controller.abort(),30000);
    try{
      const response=await fetch("https://play.rust-lang.org/execute",{
        method:"POST",signal:controller.signal,credentials:"omit",referrerPolicy:"no-referrer",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({channel:"stable",mode:"debug",edition:"2024",crateType:"bin",
          tests:false,backtrace:false,code:job.code})
      });
      if(!response.ok)throw Error();
      const data=await response.json();
      if(job.id!==serial)return;
      const stdout=String(data.stdout||"").slice(0,50000).trimEnd();
      const stderr=String(data.stderr||data.error||"").slice(0,12000).trimEnd();
      // Keep user eprintln! output and compiler warnings, excluding Cargo's progress lines.
      const diagnostics=stderr.split("\n").filter(line=>!/^\s*(?:Compiling playground |Finished .+ target\(s\) in |Running `target\/)/.test(line)).join("\n").trim();
      const lines=[stdout,diagnostics].filter(Boolean);
      result(data.success?{logs:lines}:{error:lines.join("\n")||t("rustOffline")});
    }catch{if(job.id===serial)result({error:t("rustOffline")});}
  }

  async function execute(manual=false,resume=false){
    if(!panel.open||(remote()&&!manual))return;
    stop();
    if(!resume)clearInput();
    focusInput=manual||document.activeElement===example;
    const job={id:serial,code:code.value,inputs:[...inputs]};
    panel.setAttribute("aria-busy","true");
    log.classList.remove("failure");
    log.dataset.busy="true";
    log.textContent=t("running");
    ctx.clearRect(0,0,32,32);
    screen.draw();
    if(remote())return runRust(job);
    const fail=()=>{if(serial===job.id)result({unavailable:true});};
    const receive=data=>{if(serial===job.id&&data.id===job.id)result(data);};
    watchdog=setTimeout(fail,18000);
    try{
      const names=language==="ts"?["runner","typescript"]:[programs[language].engine];
      const source=(await Promise.all(names.map(engine))).join("\n");
      if(serial!==job.id||!panel.open)return;
      clearTimeout(watchdog);
      watchdog=setTimeout(()=>result({timeout:true}),3500);
      if(language==="py"){
        cleanup=runPython(source,job,receive,fail);
      }else{
        const url=URL.createObjectURL(new Blob([source],{type:"text/javascript"}));
        let worker;
        cleanup=()=>{worker?.terminate();URL.revokeObjectURL(url);};
        worker=new Worker(url);
        worker.onmessage=({data})=>receive(data);
        worker.onerror=e=>{e.preventDefault();fail();};
        worker.postMessage(job);
      }
    }catch{fail();}
  }

  function update(){
    drafts.set(key(),code.value);
    refreshNumbers();
    stop();
    clearInput();
    if(auto())delay=setTimeout(execute,320);
    screen.draw();
  }
  code.addEventListener("input",()=>{undo.hidden=true;update();});
  code.addEventListener("keydown",event=>{
    if(event.key==="Enter"&&(event.ctrlKey||event.metaKey)){
      event.preventDefault();
      if(!remote())execute(true);
      else run.focus();
    }
  });
  run.onclick=()=>execute(true);
  live.onchange=()=>{if(auto())execute();else stop();};
  function showDraft(value){
    stop();
    clearInput();
    drafts.set(key(),value);
    code.value=value;
    code.setSelectionRange(0,0);
    code.scrollTop=code.scrollLeft=0;
    refreshNumbers();
    ctx.clearRect(0,0,32,32);
    log.classList.remove("failure");
    log.textContent=remote()?t("rustHelp"):"";
    screen.draw();
    if(auto())execute();
  }
  reset.onclick=()=>{
    if(code.value===original())return;
    beforeReset=code.value;
    undo.hidden=false;
    showDraft(original());
  };
  undo.onclick=()=>{undo.hidden=true;showDraft(beforeReset);};
  panel.querySelector("#download-code").onclick=()=>{
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([code.value],{type:"text/plain;charset=utf-8"}));
    a.download="drain."+language;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };

  function closeMenus(){
    for(const trigger of [selector,example]){
      trigger.setAttribute("aria-expanded","false");
      panel.querySelector("#"+trigger.getAttribute("aria-controls")).hidden=true;
    }
  }
  function picker(trigger,items){
    trigger.onclick=()=>{
      const open=items.hidden;
      closeMenus();
      if(open){
        trigger.setAttribute("aria-expanded","true");
        items.hidden=false;
        items.querySelector('[aria-current=true]').focus({preventScroll:true});
      }
    };
    items.onkeydown=e=>{
      const buttons=[...items.children].filter(el=>!el.hidden),pos=buttons.indexOf(e.target);
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){
        e.preventDefault();
        buttons[(pos+(e.key==="ArrowUp"?-1:1)+buttons.length)%buttons.length].focus();
      }else if(e.key==="Escape"){
        e.preventDefault();e.stopPropagation();closeMenus();trigger.focus();
      }
    };
    // WebKit can focus the dialog between pointerdown and click on a menu item.
    trigger.parentElement.addEventListener("keydown",e=>{
      if(e.key==="Tab")setTimeout(()=>{
        if(!trigger.parentElement.contains(document.activeElement))closeMenus();
      },0);
    });
  }
  picker(selector,languageList);
  picker(example,samples);
  panel.addEventListener("pointerdown",e=>{if(!e.target.closest(".picker"))closeMenus();});
  for(const [id,program] of Object.entries(programs)){
    const item=document.createElement("button");
    item.dataset.program=id;
    const badge=document.createElement("b");
    badge.className="badge";
    badge.textContent=program.badge;
    badge.style.backgroundColor=program.color;
    item.append(badge,program.name);
    item.onclick=()=>{
      closeMenus();
      selector.focus();
      if(language===id)return;
      language=id;
      active=selections.get(language)||"heart";
      switchDraft();
    };
    languageList.append(item);
  }
  for(const id of Object.keys(programs.py.samples)){
    const item=document.createElement("button");
    item.dataset.sample=id;
    item.onclick=()=>{
      closeMenus();
      example.focus();
      if(active===id)return;
      active=id;
      selections.set(language,active);
      switchDraft();
    };
    samples.append(item);
  }
  function labels(){
    const program=programs[language];
    for(const el of languageList.children)el.setAttribute("aria-current",String(el.dataset.program===language));
    for(const el of samples.children){
      el.hidden=!(el.dataset.sample in program.samples);
      el.setAttribute("aria-current",String(el.dataset.sample===active));
      el.textContent=t(el.dataset.sample);
    }
    example.querySelector("span").textContent=t(active);
    selector.querySelector("span").textContent=program.name;
    selector.setAttribute("aria-label",t("programming")+" · "+program.name);
    example.setAttribute("aria-label",t("examples")+" · "+t(active));
    for(const badge of panel.querySelectorAll("#programming .badge,.source .badge")){
      badge.textContent=program.badge;
      badge.style.backgroundColor=program.color;
    }
    code.setAttribute("aria-label",program.name);
    panel.querySelector("#filename").textContent="drain."+language;
    panel.querySelector("#download-code").title=t("saveCode");
    panel.dataset.language=language;
    panel.querySelector("#engine-name").textContent=program.name;
    live.parentElement.hidden=remote();
    run.querySelector("span").textContent=t(remote()?"rustRun":"run");
    run.title=remote()?t("rustHelp"):"Ctrl + Enter";
    const note=remote()?"rustHelp":language==="sql"?"sqlHelp":"pixelHelp";
    helper.textContent=(remote()?"":t("local")+" · ")+t(note);
    if(language==="py")helper.textContent="MicroPython · "+helper.textContent;
  }
  function switchDraft(){
    undo.hidden=true;
    labels();
    showDraft(drafts.get(key())??original());
  }
  code.value=original();
  code.setSelectionRange(0,0);
  function openEditor(){
    if(panel.open)return;
    labels();
    panel.showModal();
    panel.scrollTop=0;
    refreshNumbers();
    if(auto())execute();
    else if(remote())log.textContent=t("rustHelp");
    screen.draw();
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
    if(panel.open)return;
    closeMenus();
    stop();
    clearInput();
    screen.close();
    const target=document.querySelector(".stage.ready #model")||still;
    target.focus({preventScroll:true});
  });
})();
