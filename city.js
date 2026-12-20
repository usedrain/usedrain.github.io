// Three pixel layers share the same skyline in both colour schemes.
(() => {
  const town = document.querySelector(".skyline");
  const sky = document.querySelector(".night");
  const layers = [...town.children];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const nightScene = layers.map(canvas => ({
    canvas,
    backdrop: document.createElement("canvas"),
    lights: []
  }));
  const viaduct = document.createElement("canvas");
  const traffic = document.createElement("canvas");
  viaduct.style.width = traffic.style.width = "100%";
  town.append(viaduct, traffic);
  const railY = 64;
  const roadY = 77;
  let palette;
  let frame = 0;
  let motionTime = 0;
  let lastFrame;
  let lastTraffic = 0;
  let lastLights = 0;
  let seed;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed / 4294967296;
  }

  function pixel(context, color, x, y, width, height) {
    context.fillStyle = color;
    context.fillRect(Math.floor(x), Math.floor(y), Math.ceil(width), Math.ceil(height));
  }

  function draw() {
    const day = document.documentElement.dataset.theme==="light";
    const w=Math.ceil(town.clientWidth/(innerWidth<700?2:3));
    const h=84;
    const shadows=day?["#c7c0eb","#aca4da","#8b82bd"]:["#302556","#1c193d","#100f24"];
    const sides=day?["#b9b0e1","#a49bce","#8176b8"]:["#28204b","#16142f","#0c0b1c"];
    const windows=day?["#fff4c2","#e9dcff","#b0e2ff"]:["#8764d4","#ffb285","#70dada","#f48cbb"];
    palette = day ? {
      shadow: "#8e83b1", deck: "#a99bc7", rail: "#675d8d", masonry: "#988dbb",
      train: "#51446e", roof: "#8475a9", stripe: "#766298", glass: "#c5e1ee",
      warm: "#fff2bc", lamp: "#eac08d", red: "#ad527c", road: "#a095bb"
    } : {
      shadow: "#111024", deck: "#242040", rail: "#615187", masonry: "#35294f",
      train: "#27213f", roof: "#8e78bc", stripe: "#684d95", glass: "#8bd5df",
      warm: "#ffe0a2", lamp: "#ffa97c", red: "#fa739f", road: "#18142c"
    };
    nightScene.forEach(({canvas,backdrop,lights},layer)=>{
      seed=9551+layer*431;
      canvas.width=backdrop.width=w;
      canvas.height=backdrop.height=h;
      lights.length=0;
      const c=backdrop.getContext("2d");
      function rect(color,x,y,b,d) {
        pixel(c,color,x,y,b,d);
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
          rect(tint,x+1,y-4,5,4);
          if (y-t>=0) lights.push({x:x+3,y:y-t,width:1,color:palette.red,beacon:true});
        }
        if(random()<.27)rect(rim,x,y,bw*.72,1);
        const pitch=random()<.5?3:4;
        const color=windows[Math.floor(random()*windows.length)];
        const wide=random()<.34?2:1;
        for(let j=3;j<height;j+=pitch){
          for(let k=2;k<bw-2;k+=3){
            if(random()<.58)continue;
            const alpha=.16+random()*.65;
            const glow=random()<.74?color:rim;
            if ((k*13+j*3+x)%17===0 && y+j<railY) {
              lights.push({x:x+k,y:y+j,width:wide,color:glow,alpha});
            } else {
              c.globalAlpha=alpha;
              rect(glow,x+k,y+j,wide,1);
            }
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
    viaduct.width=traffic.width=w;
    viaduct.height=traffic.height=h;
    drawViaduct();
    refresh();
  }

  function drawLights(time, still) {
    for (const {canvas,backdrop,lights} of nightScene) {
      const c = canvas.getContext("2d");
      c.clearRect(0,0,canvas.width,canvas.height);
      c.drawImage(backdrop,0,0);
      for (const {x,y,width,color,alpha,beacon} of lights) {
        const offset = x*117+y*169;
        const period = beacon ? 3700 : 6800+(offset%4500);
        const phase = ((time+offset)%period)/period;
        const beaconOpacity = phase < .17 ? 1 : .27;
        const windowOpacity = phase < .22 ? .28 : .9;
        if (beacon) c.globalAlpha = still ? .8 : beaconOpacity;
        else c.globalAlpha = still ? alpha : alpha * windowOpacity;
        pixel(c,color,x,y,width,1);
      }
      c.globalAlpha = 1;
    }
  }

  function drawViaduct() {
    const c = viaduct.getContext("2d");
    const {width:w} = viaduct;
    const {shadow,deck,rail,masonry,road,lamp,red} = palette;
    const rect = (color,x,y,b,d) => pixel(c,color,x,y,b,d);

    for (let x=9;x<w;x+=34) {
      rect(shadow,x,railY+2,5,roadY-railY-2);
      rect(masonry,x,railY+3,2,roadY-railY-3);
      rect(shadow,x-3,railY+3,11,3);
      rect(deck,x-1,railY+5,7,2);
      rect(masonry,x-4,railY+3,2,2);
      rect(masonry,x+7,railY+3,2,2);
    }
    rect(shadow,0,railY,w,4);
    rect(deck,0,railY+1,w,1);
    rect(rail,0,railY-1,w,1);
    rect(road,0,roadY,w,4);
    for (let x=0;x<w;x+=9) {
      rect(masonry,x,railY+2,2,1);
      rect(masonry,x+2,roadY+2,3,1);
    }

    for (let x=28;x<w;x+=68) {
      rect(deck,x,roadY-4,1,4);
      rect(masonry,x-2,roadY-5,3,1);
      rect(lamp,x-2,roadY-4,2,1);
    }
    for (let x=45;x<w;x+=110) {
      rect(deck,x,railY-6,1,5);
      rect(shadow,x-1,railY-7,3,3);
      rect(red,x,railY-6,1,1);
    }
  }

  function drawTraffic(time, still) {
    const c = traffic.getContext("2d");
    const {width:w,height:h} = traffic;
    c.clearRect(0,0,w,h);
    const {shadow,train,roof,stripe,glass,warm,red} = palette;
    const rect = (color,x,y,b,d) => pixel(c,color,x,y,b,d);
    const cars = w<230 ? 3 : 4;
    const carWidth = 19;
    const gap = 2;
    const trainLength = (carWidth+gap)*cars-gap;
    const travel = w+trainLength;
    const speed = w/14500;
    const distance = (time*speed+trainLength+w*.12)%(travel+w*.34);
    const trainX = still ? Math.floor(w*.65-trainLength/2) : Math.floor(distance-trainLength);
    const y = railY-10;

    if (trainX<w) {
      rect(shadow,trainX,y+7,trainLength,2);
      for (let car=0;car<cars;car++) {
        const x = trainX+car*(carWidth+gap);
        const engine = car===cars-1;
        rect(roof,x+1,y,carWidth-3,1);
        rect(train,x,y+1,carWidth-(engine?1:0),6);
        rect(train,x+carWidth-2,y+2,engine?3:2,5);
        rect(stripe,x,y+5,carWidth+(engine?1:0),1);
        for (let window=0;window<4;window++) {
          const inset = window*4+2;
          rect((car+window)%4===0?glass:warm,x+inset,y+2,2,2);
        }
        rect(roof,x+5,y+2,1,5);
        if (engine) {
          rect(glass,x+carWidth-2,y+2,2,2);
          rect(warm,x+carWidth,y+5,1,1);
          c.globalAlpha = .44;
          rect(warm,x+carWidth+1,y+5,4,1);
          c.globalAlpha = 1;
        } else if (car===0) {
          rect(red,x,y+5,1,1);
        }
        rect(roof,x+3,y+8,2,1);
        rect(roof,x+carWidth-5,y+8,2,1);
      }
    }

    for (let car=0;car<3;car++) {
      const direction = car===1 ? -1 : 1;
      const distance = still ? (car+1)*w/4 : ((car+1)*w/4+time*(.008+car*.003))%(w+12);
      const x = direction>0 ? distance-6 : w-distance;
      const y = roadY+(car===1?2:0);
      rect(roof,x+1,y-1,3,1);
      rect(train,x,y,5,2);
      rect(red,direction>0?x:x+4,y,1,1);
      rect(warm,direction>0?x+4:x,y,1,1);
    }
  }

  function tick(now) {
    frame = 0;
    motionTime += lastFrame===undefined ? 0 : now-lastFrame;
    lastFrame = now;
    if (motionTime-lastTraffic>=50) {
      drawTraffic(motionTime,false);
      lastTraffic = motionTime;
    }
    if (motionTime-lastLights>=180) {
      drawLights(motionTime,false);
      lastLights = motionTime;
    }
    frame = requestAnimationFrame(tick);
  }

  function refresh() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastFrame = undefined;
    lastTraffic = lastLights = motionTime;
    drawLights(motionTime,reduced.matches);
    drawTraffic(motionTime,reduced.matches);
    if (!document.hidden&&!reduced.matches) frame = requestAnimationFrame(tick);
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
  reduced.addEventListener("change",()=>{
    move();
    refresh();
  });
  document.addEventListener("visibilitychange",refresh);
  draw();move();
})();
