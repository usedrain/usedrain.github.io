"use strict";
(() => {
  const panel=document.querySelector("#studio");
  const display=panel.querySelector("#crt-screen");
  const ctx=display.getContext("2d");
  const code=panel.querySelector("#code");
  const log=panel.querySelector("#log");
  const graphic=panel.querySelector("#output");
  const input=panel.querySelector("#console-input");
  const answer=panel.querySelector("#answer");
  const prompt=panel.querySelector("#prompt");
  const compact=matchMedia("(max-width: 760px)");
  const paint=detail=>window.dispatchEvent(new CustomEvent("drain-preview",{detail}));
  ctx.scale(2,2);
  ctx.textBaseline="middle";
  const bg=ctx.createRadialGradient(220,154,12,240,180,337);
  bg.addColorStop(0,"#172340");
  bg.addColorStop(1,"#070b1f");
  function font(size,weight=500){
    ctx.font=weight+" "+size+"px JetBrains, monospace";
  }
  function fit(text,width){
    if(ctx.measureText(text).width<=width)return text;
    const chars=Array.from(text);
    while(chars.length&&ctx.measureText(chars.join("")+"…").width>width)chars.pop();
    return chars.join("")+"…";
  }
  function draw(){
    if(!panel.open)return;
    const small=compact.matches;
    const px=graphic.getContext("2d",{willReadFrequently:true}).getImageData(0,0,32,32).data;
    let left=32,top=32,right=-1,bottom=-1;
    for(let i=0;i<1024;i++){
      if(!px[i*4+3])continue;
      const x=i%32,y=i>>5;
      left=Math.min(x,left);right=Math.max(x,right);
      top=Math.min(y,top);bottom=Math.max(y,bottom);
    }
    const hasArt=right!==-1;
    ctx.fillStyle=bg;
    ctx.fillRect(0,0,512,360);
    const lines=code.value.split("\n");
    const cursor=code.value.slice(0,code.selectionStart).split("\n");
    const index=cursor.length-1;
    const rowCount=small?2:3;
    const start=Math.max(0,Math.min(index-1,lines.length-rowCount));
    const lineHeight=small?44:34;
    const codeSize=small?31:24;
    font(codeSize);
    for(let row=0;row<rowCount&&row+start<lines.length;row++){
      const n=start+row,y=(small?42:36)+row*lineHeight;
      let part=lines[n].replace(/\t/g,"  ");
      const col=cursor.at(-1).length;
      const skip=n===index?Math.max(0,col-Math.floor(410/ctx.measureText("0").width)):0;
      if(skip)part="…"+part.slice(skip);
      ctx.fillStyle=n===index?"#ccadff":"#7086b2";
      ctx.fillText(n===index?"›":String(n+1),23,y,42);
      ctx.fillStyle=n===index?"#fbf5ff":"#bbbfe1";
      ctx.fillText(fit(part.slice(0,60),440),68,y,416);
    }
    ctx.fillStyle="#3c4867";
    ctx.fillRect(20,120,472,2);
    ctx.fillStyle=log.classList.contains("failure")?"#ff8aaa":"#7ef6ce";
    ctx.fillRect(21,120,64,3);
    const waiting=!input.hidden;
    const status=log.textContent;
    const failed=log.classList.contains("failure");
    const result=status.split("\n");
    // Match the visible text in the scrollable console. Keep the latest answer in view.
    const scroll=log.scrollHeight-log.clientHeight;
    const fraction=scroll>0?Math.max(0,Math.min(1,log.scrollTop/scroll)):1;
    let maxRows=small?4:5;
    if(hasArt){
      const w=right-left+1,h=bottom-top+1;
      const k=Math.min(235/w,133/h);
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(graphic,left,top,w,h,Math.round(256-w*k/2),Math.round(204-h*k/2),Math.round(w*k),Math.round(h*k));
      ctx.imageSmoothingEnabled=true;
      maxRows=1;
    }
    if(waiting)result.push((prompt.textContent||"› ")+answer.value+"▌");
    const size=hasArt?(small?36:30):result.length===1&&status.length<=16?(small?48:42):small?35:28;
    font(size,600);
    const rows=[];
    const columns=Math.floor(458/ctx.measureText("0").width);
    for(const entry of result){
      const chars=Array.from(entry);
      for(let i=0;i<chars.length;i+=columns){
        rows.push(chars.slice(i,i+columns).join(""));
      }
    }
    const offset=Math.round((waiting?1:fraction)*Math.max(0,rows.length-maxRows));
    const visible=rows.slice(offset,offset+maxRows);
    const spacing=small?47:38;
    for(let i=0;i<visible.length;i++){
      const str=visible[i];
      const single=hasArt||visible.length===1;
      const y=hasArt?305:single?231:235+(i-(visible.length-1)*.5)*spacing;
      ctx.fillStyle=failed?"#ff8ca7":waiting&&i===visible.length-1?"#ffdd81":"#7af7d1";
      ctx.textAlign=single?"center":"left";
      ctx.fillText(str,single?256:27,y,458);
    }
    ctx.textAlign="left";
    paint(display);
  }
  let frame=0;
  function refresh(){
    if(!frame&&panel.open)frame=requestAnimationFrame(()=>{frame=0;draw();});
  }
  for(const event of ["keyup","click","select","input","selectionchange"])code.addEventListener(event,refresh);
  answer.addEventListener("input",refresh);
  log.addEventListener("scroll",refresh);
  compact.addEventListener("change",refresh);
  document.fonts.ready.then(refresh);
  window.drainScreen={draw,close:()=>paint(null)};
})();
