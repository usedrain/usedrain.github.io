// Three pixel layers share the same skyline in both colour schemes.
(() => {
  const town = document.querySelector(".skyline");
  const sky = document.querySelector(".night");
  const layers = [...town.children];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let seed;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed / 4294967296;
  }
  function draw() {
    const day = document.documentElement.dataset.theme==="light";
    const w=Math.ceil(town.clientWidth/(innerWidth<700?2:3));
    const h=84;
    const shadows=day?["#c7c0eb","#aca4da","#8b82bd"]:["#302556","#1c193d","#100f24"];
    const sides=day?["#b9b0e1","#a49bce","#8176b8"]:["#28204b","#16142f","#0c0b1c"];
    const windows=day?["#fff4c2","#e9dcff","#b0e2ff"]:["#8764d4","#ffb285","#70dada","#f48cbb"];
    layers.forEach((canvas,layer)=>{
      seed=9551+layer*431;
      canvas.width=w;canvas.height=h;
      const c=canvas.getContext("2d");
      function rect(color,x,y,b,d) {
        c.fillStyle=color;
        c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(b),Math.ceil(d));
      }
      for(let x=-3;x<w;){
        const bw=Math.floor(6+random()*11+layer*4);
        const outer=Math.pow(Math.abs(2*(x+bw/2)/w-1),3);
        const height=Math.floor((18+random()*21+outer*26)*[1,.74,.46][layer]);
        const y=h-height;
        const tint=shadows[layer],edge=sides[layer],rim=day?"#d1c7ff":"#574183";
        rect(edge,x,y,bw,height);
        rect(tint,x,y,bw*.73,height);
        if(random()<.63) rect(tint,x+2,y-2,bw*.5,2);
        if(random()<.3){
          const t=5+Math.floor(random()*9);
          rect(tint,x+3,y-t,1,t);
          rect("#fc709f",x+3,y-t,1,1);
          rect(tint,x+1,y-4,5,4);
        }
        if(random()<.27)rect(rim,x,y,bw*.72,1);
        const pitch=random()<.5?3:4;
        const color=windows[Math.floor(random()*4)];
        const wide=random()<.34?2:1;
        for(let j=3;j<height;j+=pitch){
          for(let k=2;k<bw-2;k+=3){
            if(random()<.58)continue;
            c.globalAlpha=.16+random()*.65;
            rect(random()<.74?color:rim,x+k,y+j,wide,1);
          }
        }
        c.globalAlpha=1;
        if(layer===1 && bw>12 && random()<.2){
          rect(edge,x+2,y+2,3,10);
          rect("#ae68db",x+3,y+3,1,8);
        }
        x+=bw+Math.floor(random()*3);
      }
    });
  }
  seed=73891;
  for(let i=0;i<100;i++){
    const dot=document.createElement("i");
    dot.style.cssText="left:"+random()*100+"%;top:"+random()*90+"%;--star:"+(random()>.84?3:2)+"px;animation-delay:-"+random()*7+"s";
    sky.append(dot);
  }
  function move() {
    const progress=reduced.matches?0:Math.min(1,scrollY/(document.documentElement.scrollHeight-innerHeight||1));
    layers.forEach((canvas,i)=>canvas.style.transform="translateX("+(-progress*(1+i)*1.5)+"%)");
  }
  new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});
  addEventListener("resize",draw);
  addEventListener("scroll",move,{passive:true});
  reduced.addEventListener("change",move);
  draw();move();
})();
