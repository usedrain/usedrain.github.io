import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import mark from "./logo.svg";

const mount = document.querySelector(".stage");
const surface = document.querySelector("#model");
const speech = document.querySelector("#speech");
const speechText = speech.querySelector("span");
const media = matchMedia("(prefers-reduced-motion: reduce)");
const mobile = matchMedia("(max-width: 800px)");
const clamp = (v, min=0, max=1) => Math.min(max, Math.max(min,v));
const mix = (a,b,t) => a+(b-a)*t;
const ease = x => x*x*(3-2*x);
const text=window.drainText;
let line=-1, hideSpeech;
function translateSpeech(){
  if(line>=0)speechText.textContent=text("meows")[line];
}
new MutationObserver(translateSpeech).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
function speak(){
  line=(line+1)%text("meows").length;
  translateSpeech();
  speech.hidden=false;
  speech.classList.remove("talking");
  void speech.offsetWidth;
  speech.classList.add("talking");
  clearTimeout(hideSpeech);
  if(!webgl)hideSpeech=setTimeout(()=>speech.hidden=true,2450);
}
const webgl = surface.getContext("webgl2", {alpha:true,antialias:true,preserveDrawingBuffer:true});
if (webgl) start();
else {
  surface.hidden=true;
  const still=document.querySelector(".still");
  speech.classList.add("still-speech");
  function idle(){
    const rect=still.getBoundingClientRect();
    if(!media.matches&&!document.hidden&&rect.bottom>0&&rect.top<innerHeight)speak();
    setTimeout(idle,11000);
  }
  setTimeout(idle,2100);
}

function start(){
  const renderer = new T.WebGLRenderer({canvas:surface,context:webgl,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-4,4,4,-4,.1,80);
  camera.position.z = 20;
  const group = (parent,x=0,y=0,z=0) => {
    const node = new T.Group(); parent.add(node); node.position.set(x,y,z); return node;
  };
  const rig = group(scene), desk = group(rig), computer = group(desk);
  const matCache = new Map(), geomCache = new Map();
  function material(color){
    if (typeof color !== "string") return color;
    if(!matCache.has(color))matCache.set(color,new T.MeshStandardMaterial({color,roughness:.72}));
    return matCache.get(color);
  }
  function block(parent,color,x,y,z,w,h,d,r=0){
    const id = [w,h,d,r].join();
    if(!geomCache.has(id)) geomCache.set(id,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d));
    const obj = new T.Mesh(geomCache.get(id),material(color));
    obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  const flat = color => new T.MeshBasicMaterial({color});
  function light(color,power,x,y,z){
    const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);
  }
  scene.add(new T.HemisphereLight(0xfffaff,0x6358ad,1.36));
  light(0xfff2ee,1.85,-4,7,5);
  light(0xb99bff,2.4,2,3,-4);
  light(0x938cff,.68,5,1,1);
  function paintMap(w,h){
    const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    const ctx=canvas.getContext("2d");return {ctx,texture};
  }
  const shadow=paintMap(128,128);
  const fade=shadow.ctx.createRadialGradient(64,64,3,64,64,64);
  fade.addColorStop(0,"#11092ff0");fade.addColorStop(.52,"#100730af");fade.addColorStop(1,"#12073400");
  shadow.ctx.fillStyle=fade;shadow.ctx.fillRect(0,0,128,128);
  function shade(parent,x,y,z,w,h,horizontal=false,opacity=.75){
    const pad = new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shadow.texture,transparent:true,opacity,depthWrite:false}));
    pad.position.set(x,y,z);if(horizontal)pad.rotation.x=-Math.PI/2;parent.add(pad);return pad;
  }
  const cream="#e8e4f4", lilac="#a49bbd", dark="#242039", seam="#665c85";
  // A stepped plastic shell, deep inset CRT and a heavy swivel stand.
  block(computer,seam,0,-2.14,-.02,3.54,.18,2.35,.07);
  block(computer,"#c6bfdd",0,-2.02,-.02,3.58,.22,2.37,.07);
  block(computer,lilac,0,-1.82,-.07,2.68,.37,1.87,.08);
  shade(computer,0,-1.905,0,4.4,3.1,true);
  block(computer,"#b7b0cb",0,.05,-.76,3.44,2.97,1.84,.2);
  block(computer,"#d5cfe3",0,0,-.04,3.99,3.35,1.72,.17);
  block(computer,seam,0,0,.79,3.95,3.31,.1,.045);
  const bezel=block(computer,cream,0,0,1.12,4,3.38,.67,.155);
  block(computer,"#9f97b6",0,.18,1.448,3.55,2.6,.16,.078);
  block(computer,"#514966",0,.175,1.51,3.41,2.48,.15,.07);
  block(computer,"#1a162c",0,.17,1.565,3.32,2.39,.16,.08);
  const display=paintMap(1024,720);
  display.ctx.scale(2,2);
  const glass=new T.MeshBasicMaterial({map:display.texture});
  const screen=new T.PlaneGeometry(3.21,2.27,40,30);
  const points=screen.attributes.position;
  for(let i=0;i<points.count;i++){
    const u=points.getX(i)/1.605,v=points.getY(i)/1.135;
    const rim=Math.pow(u*v,8);
    points.setXYZ(i,u*1.605*(1-.05*rim),v*1.135*(1-.06*rim),.13*(1-u*u)*(1-v*v));
  }
  const tube=new T.Mesh(screen,glass);tube.position.set(0,.17,1.65);computer.add(tube);
  for(const s of [-1,1]){
    for(let i=0;i<8;i++){
      block(computer,seam,s*1.999,.56,-.56+i*.158,.014,1.18,.076,.005);
      block(computer,"#cfc4e5",s*2,.55,-.51+i*.158,.016,1.13,.027);
    }
    for(let i=0;i<5;i++)block(computer,seam,s*1.72,.66,-1.43+i*.113,.02,.72,.055);
    for(let i=0;i<5;i++)block(computer,seam,s*1.999,-1.16+i*.106,-.01,.018,.05,1);
  }
  for(let i=0;i<7;i++)block(computer,seam,-1.5+i*.118,-1.34,1.457,.059,.24,.026,.01);
  block(computer,lilac,1.35,-1.335,1.454,.57,.327,.055,.025);
  block(computer,"#776d93",1.35,-1.35,1.477,.48,.25,.06,.025);
  block(computer,cream,1.35,-1.326,1.516,.41,.186,.08,.03);
  block(computer,dark,.78,-1.335,1.46,.17,.1,.03,.01);
  block(computer,flat("#53ffc7"),.78,-1.33,1.48,.115,.066,.015);
  for(let i=0;i<3;i++) block(computer,"#9086aa",-.27+i*.21,-1.334,1.46,.142,.08,.055,.016);
  // All pixels are individual volumes so the cat remains dimensional when turned.
  const fur="#222139", black="#131323", highlight="#3b365b", pink="#ff929d", gold=flat("#ffcf57");
  const cat=group(desk,0,1.7,0), body=group(cat);
  block(body,black,.12,.19,.02,3.38,.435,2.1,.08);
  block(body,fur,.18,.55,-.04,3.26,.78,2.22,.065);
  block(body,fur,.17,.926,-.06,2.9,.45,1.88,.05);
  block(body,fur,.22,1.145,-.12,2.28,.2,1.53,.022);
  block(body,highlight,1.56,.923,.31,.16,.115,.24,.014);
  block(body,highlight,1.29,1.155,.34,.23,.043,.19);
  const head=group(cat,-.69,.71,1.03);
  const cube=(p,c,x,y,z,w,h,d)=>block(p,c,x*.12,y*.12,z*.12,w*.12,h*.12,d*.12,.008);
  cube(head,fur,0,.4,0,16,10,9);
  cube(head,fur,0,0,0,18,6,8.5);
  cube(head,fur,0,5.8,0,12,1,8);
  cube(head,black,0,-4.7,0,14,1.4,8);
  const ears=[];
  for(const s of [-1,1]){
    const ear=group(head,s*.661,.514,0);
    ears.push(ear);
    cube(ear,fur,0,1,.1,5,4,5);
    cube(ear,fur,s,3.8,.1,3,2,5);
    cube(ear,fur,s*1.5,5,.1,2,1.2,4.9);
    cube(ear,"#c97fa0",s*.5,2,2.75,2,2,.4);
    cube(ear,pink,s,3.5,2.7,1,1,.4);
    cube(ear,highlight,s*1.5,5.59,.1,2,.1,4.9);
  }
  const eyes=[];
  for(const s of [-1,1]){
    const eye=group(head,s*.488,.024,.551);
    eyes.push(eye);
    cube(eye,gold,0,0,0,2.4,3.12,.32);
    cube(eye,flat("#fffbe1"),-.61,.9,.19,1,1,.15);
    cube(head,"#d17d99",s*5.7,-2.02,4.56,2,.62,.18);
    cube(head,highlight,s*8.95,-.84,4.49,3.5,.44,.28);
    cube(head,highlight,s*9.52,-2.16,4.49,2.4,.42,.28);
  }
  cube(head,pink,0,-1,4.65,1.42,.78,.4);
  const mouth=block(head,"#130e28",0,-.32,.561,.263,.14,.012);
  const tongue=block(head,flat("#ff8da7"),0,-.373,.572,.148,.073,.018);
  cube(head,"#9c84ad",0,-1.76,4.64,.52,.9,.22);
  for(let i of [-1,1]){
    cube(head,"#bca8d2",i*.86,-2.18,4.64,1.26,.49,.21);
    cube(head,"#bca8d2",i*1.65,-1.78,4.64,.37,.45,.21);
  }
  cube(head,highlight,-4.7,4.23,4.51,3,.58,.06);
  cube(head,highlight,-2.24,4.23,4.51,.85,.58,.06);
  shade(computer,-.6,1.39,1.529,2.6,.9);
  const paws=[];
  for(const x of [-1.4,.19]){
    const paw=group(cat,x,0,1.43);paws.push(paw);
    block(paw,fur,0,.08,-.13,.57,.52,.9,.052);
    block(paw,black,0,-.1,.1,.59,.56,.45,.039);
    block(paw,fur,0,-.055,.15,.55,.49,.43,.042);
    for(let i=-1;i<=1;i++) block(paw,highlight,i*.15,-.246,.366,.083,.086,.04);
  }
  const tail=Array.from({length:18},(_,i)=>block(cat,i>15?highlight:i%6<2?black:fur,0,0,0,.39,.39,.38,.037));
  const heart=group(cat,1.38,1.6,.77);
  ["01100110","11111111","11111111","11111111","01111110","00111100","00011000"].forEach((row,y)=>{
    [...row].forEach((bit,x)=>{if(bit==="1")block(heart,y===1&&x===1?flat("#fff0ed"):y>4?"#fa3875":"#ff5984",(x-3.5)*.084,(3-y)*.084,0,.085,.085,.16);});
  });
  // Screen phosphor and native scanlines.
  let previous="",overScreen=false;
  const logo=new Image();
  logo.onload=()=>{previous="";dirty=true;};
  logo.src=mark;
  const tv=document.querySelector("#studio-tv");
  let preview=null;
  window.addEventListener("drain-preview",e=>{
    const wasOpen=!!preview;
    preview=e.detail;
    if(!!preview!==wasOpen){
      drag=null;
      spin=velocity=roll=tx=ty=yaw=pitch=0;
      speech.hidden=true;
      showMobilePad();
      running=true;
      resize();
      nextCall=performance.now()+3600;
    }
    previous="";
    dirty=true;
  });
  function screenDraw(page,index,fold){
    const power=clamp((fold-.12)/.28);
    const code=[page,index,Math.round(power*40),overScreen].join();
    if(previous===code)return;
    previous=code;
    const c=display.ctx;
    const g=c.createRadialGradient(254,182,0,254,182,311);
    g.addColorStop(0,"#172842");g.addColorStop(.74,"#11192f");g.addColorStop(1,"#06091b");
    c.fillStyle=g;c.fillRect(0,0,512,360);
    c.shadowColor="#36ffcb";c.shadowBlur=20;c.fillStyle="#70ffda";
    if(power>0){
      const length=(1-ease(clamp((power-.52)/.48)))*404;
      const height=4+(1-power)**3*35;
      c.fillRect(256-length/2,180-height/2,length,height);
    }else if(preview){
      c.shadowBlur=0;
      c.drawImage(preview,0,0,512,360);
      display.texture.needsUpdate=true;
      return;
    }else if(page===1){
      if(index===0){
        const palette=["#ff70a1","#ffae54","#ffe075","#64ffd2","#84bcff","#c69bff"];
        for(let i=0;i<6;i++)for(let j=0;j<20;j++){
          c.fillStyle=palette[i];c.shadowBlur=0;
          c.fillRect(96+j*16,94+Math.floor(Math.sin(j*.42)*1.8)*16+i*16,16,16);
        }
      } else {
        c.textAlign="center";c.font="bold 44px monospace";
        const lines=index===1?["Lines: 42","Words: 256","Chars: 1024"]:index===2?[" /\\_/\\ ","( o.o )"," > ^ < "]:["<drain />"];
        lines.forEach((s,i)=>c.fillText(s,256,180+((1-lines.length)/2+i)*53));
      }
      c.fillStyle="#e8e5ff";c.font="bold 30px monospace";c.textAlign="center";c.shadowBlur=0;
      c.fillText(["pixel-paint","linecount","ascii-cat","usedrain.github.io"][index],256,319);
    }else{
      // Keep the entire screen available for the wordmark.
      c.shadowColor="#a376ff";
      c.shadowBlur=overScreen?19:3;
      if(logo.naturalWidth)c.drawImage(logo,12,64,488,232);
    }
    c.shadowBlur=0;
    for(let y=0;y<360;y+=6){c.fillStyle="#090d2144";c.fillRect(0,y,512,2);}
    c.fillStyle="#b8d7f213";
    c.beginPath();c.moveTo(6,0);c.lineTo(156,0);c.lineTo(0,148);c.fill();
    c.beginPath();c.moveTo(185,0);c.lineTo(201,0);c.lineTo(0,192);c.lineTo(0,179);c.fill();
    display.texture.needsUpdate=true;
  }
  // The six centre keys stay on the same board throughout the scroll.
  const pad=group(desk,0,-2.015,2.52), keyboard=group(pad);
  const ledge=group(desk);
  block(ledge,seam,0,-.17,0,4,.34,2.76,.11);
  block(ledge,"#bdb2df",0,-.08,0,4.08,.2,2.84,.09);
  block(ledge,dark,0,-.005,0,3.9,.13,2.63,.045);
  block(keyboard,seam,0,-.17,0,4.35,.18,1.64,.073);
  block(keyboard,"#ddd5ec",0,-.083,0,4.42,.19,1.67,.08);
  block(keyboard,"#655984",0,.017,0,4.23,.04,1.51,.02);
  const keys=[];
  for(let row=0;row<4;row++)for(let col=0;col<11;col++){
    if(row===3 && col>2 && col<8)continue;
    if(row>0 && row<3 && col>=4 && col<=6)continue;
    const space=row===3 && col===2;
    const color=row===0&&col===0?"#fd6c98":(col===10||space||row===3&&col>7)?"#9371f7":col===0||row===3?"#b5aaca":"#f5efff";
    const k=group(pad,(col-5+(space?2.5:0))*.377,.095,(row-1.5)*.367);
    block(k,color,0,0,0,space?2.22:.343,.186,.33,.041);
    if(!space)block(k,"#72668d",-.021,.094,-.033,.085,.006,.034);
    keys.push(k);
  }
  const pads=[];
  const names=["JS","Rs","Py","<>","#","Git"];
  const colors=["#ffcb48","#ff8150","#579ffe","#ff6268","#a682ff","#45dcaf"];
  for(let i=0;i<6;i++){
    const button=group(pad,1.63*(i%3-1),.43,i<3?-.813:.813);
    const cap=block(button,colors[i],0,0,0,1.52,.8,1.52,.16);
    const label=paintMap(128,128);
    label.ctx.font="bold 64px monospace";label.ctx.textAlign="center";label.ctx.fillStyle="#151028";label.ctx.fillText(names[i],64,86);
    const text=new T.Mesh(new T.PlaneGeometry(1.33,1.33),new T.MeshBasicMaterial({map:label.texture,transparent:true}));
    text.position.y=.404;text.rotation.x=-Math.PI/2;button.add(text);
    pads.push(cap);
  }
  const projects=[...document.querySelectorAll(".project")];
  const skills=[...document.querySelectorAll(".skill")];
  const raycaster=new T.Raycaster(), cursor=new T.Vector2();
  let active=0, skill=0, drag=null,tx=0,ty=0,yaw=0,roll=0,spin=0,velocity=0,lastTime=0;
  let reaction=0,hoverKey=-1,running=true,dirty=true;
  let nextCall=performance.now()+1900,callStart=-5000,petStart=-5000;
  let speechOnRight=false,heartOffset=0;
  const cheek=new T.Vector3();
  function placeSpeech(){
    if(speech.hidden)return;
    const w=surface.clientWidth,h=surface.clientHeight;
    const bw=speech.offsetWidth,bh=speech.offsetHeight;
    // Project the cheek to CSS pixels after all pose and camera changes.
    head.localToWorld(cheek.set(-1.06,.02,.57)).project(camera);
    const x=(cheek.x+1)*w/2,y=(1-cheek.y)*h/2;
    const left=x-bw-9;
    const useRight=speechOnRight;
    let destX=left,destY=y-bh-7;
    if(useRight){
      head.localToWorld(cheek.set(1.02,.52,.61)).project(camera);
      destX=(cheek.x+1)*w/2+6;
      destY=(1-cheek.y)*h/2-bh-10;
    }
    speech.classList.toggle("reverse",useRight);
    const minLeft=mobile.matches ? 1 : (turn<.26 ? -w*.12 : w*.077);
    const px=clamp(destX,minLeft,w-bw-1),py=clamp(destY,-10,h-bh);
    speech.style.transform="translate3d("+Math.round(px)+"px,"+Math.round(py)+"px,0)";
    speech.style.visibility=Math.abs(spin)>1.35?"hidden":"visible";
  }
  const section1=document.querySelector("#projects"),section2=document.querySelector("#about");
  const mobilePad=document.querySelector(".mobile-pad");
  const home=surface.parentElement;
  new MutationObserver(()=>{dirty=true;}).observe(speech,{attributes:true,attributeFilter:["hidden"]});
  document.body.classList.add("has-scene");
  function showMobilePad() {
    const show = mobile.matches && section2.getBoundingClientRect().top < innerHeight && home.getBoundingClientRect().bottom<=0;
    const parent=preview ? tv : show ? mobilePad : home;
    if(surface.parentElement!==parent) {
      parent.append(surface,speech);
      surface.tabIndex=preview ? -1 : 0;
      tv.classList.toggle("rendered",!!preview&&mount.classList.contains("ready"));
      speech.hidden=true;
      nextCall=performance.now()+1800;
      dirty=true;
    }
  }
  window.addEventListener("scroll",showMobilePad,{passive:true});
  window.addEventListener("resize",showMobilePad);
  showMobilePad();
  const point=e=>{
    const rect=surface.getBoundingClientRect();
    cursor.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
    raycaster.setFromCamera(cursor,camera);
    if(!keyboardMode){
      // A tap on the housing or the glass opens the same editor.
      return computer.visible && raycaster.intersectObjects([tube,bezel],false).length ? -2 : -1;
    }
    return pads.indexOf(raycaster.intersectObjects(pads,false)[0]?.object);
  };
  projects.forEach((p,i)=>{
    const choose=()=>{active=i;dirty=true;};
    p.addEventListener("mouseenter",choose);
    p.addEventListener("focus",choose);
    p.addEventListener("click",choose);
  });
  skills.forEach((el,i)=>el.addEventListener("click",()=>{skill=i;dirty=true;}));
  function call(now){
    callStart=now;
    speechOnRight=mobile.matches || turn>.25;
    nextCall=now+9200+Math.random()*5400;
    speak();
  }
  function react(){
    petStart=performance.now();
    reaction=petStart+1650;
    call(petStart);
    dirty=true;
  }
  let ignoreClick=false;
  const edit=()=>window.dispatchEvent(new Event("drain-edit"));
  surface.onpointerdown=e=>{
    if(preview||!e.isPrimary || e.button!==0)return;
    ignoreClick=false;
    surface.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,a:spin};velocity=0;
  };
  surface.onpointermove=e=>{
    if(preview)return;
    const hit=point(e);
    hoverKey=hit>=0?hit:-1;
    overScreen=hit===-2&&!drag;
    surface.style.cursor=hit!==-1?"pointer":"grab";
    dirty=true;
    if(!drag)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>(e.pointerType==="touch"?12:6))ignoreClick=true;
    if(!ignoreClick)return;
    spin=clamp(drag.a+(e.clientX-drag.x)*.011,-3.3,3.3);
    roll=clamp((e.clientY-drag.y)*.005,-.55,.5);
    dirty=true;
  };
  surface.onpointerleave=()=>{hoverKey=-1;overScreen=false;dirty=true;};
  surface.onpointerup=()=>{drag=null;};
  surface.onpointercancel=()=>{drag=null;ignoreClick=true;};
  // Open on click, after the pointer has been released, so the same tap
  // cannot dismiss the dialog by landing on its backdrop.
  surface.onclick=e=>{
    if(preview||ignoreClick&&e.detail!==0)return;
    const hit=point(e);
    if(keyboardMode){
      if(hit>=0)skills[hit].click();else react();
    }else if(hit===-2||e.detail===0)edit();
    else react();
  };
  surface.onkeydown=e=>{
    if(keyboardMode && ["ArrowRight","ArrowLeft","Enter"," "].includes(e.key)){
      e.preventDefault();
      skills[(skill+(e.key==="ArrowLeft"?5:1))%6].click();
      return;
    }
    if(e.key==="Enter"){e.preventDefault();edit();}
    if(e.key===" "){e.preventDefault();react();}
    if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
      e.preventDefault();
      const direction=e.key==="ArrowRight"?1:-1;
      spin=media.matches ? spin+direction*.4 : direction*.88;
      dirty=true;
    }
    if(e.key==="Home"){e.preventDefault();spin=roll=velocity=0;dirty=true;}
  };
  window.addEventListener("pointermove",e=>{
    if(e.pointerType==="mouse"&&!media.matches){
      tx=(e.clientX/innerWidth-.5)*.23;ty=(e.clientY/innerHeight-.5)*.17;
    }
  });
  function resize(){
    const w=surface.clientWidth,h=surface.clientHeight;
    if(!w||!h)return;
    const scale=preview?Math.min(w,h)/6.78:Math.min(w/7.15,h/7.45);
    camera.top=h/scale/2;camera.bottom=-camera.top;
    camera.right=w/scale/2;camera.left=-camera.right;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75));
    renderer.setSize(w,h,false);dirty=true;
  }
  new ResizeObserver(resize).observe(surface);resize();
  new IntersectionObserver(([entry])=>{
    running=entry.isIntersecting;
    if(!running)speech.hidden=true;
    dirty=true;
  }).observe(surface);
  window.addEventListener("scroll",()=>dirty=true,{passive:true});
  media.addEventListener("change",()=>{dirty=true;tx=0;ty=0;});
  let pitch=0,started=false,boot=0,keyboardMode=false,slide=0,turn=0;
  function labelScene(){
    surface.setAttribute("aria-label",text(keyboardMode?"keys":"scene"));
    dirty=true;
  }
  new MutationObserver(labelScene).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  function mobileProgress(){
    const {top,height}=mobilePad.getBoundingClientRect();
    const reveal=Math.min(height*.32,innerHeight*.12);
    const range=Math.min(height*1.04,innerHeight*.37);
    return ease(clamp((innerHeight-top-reveal)/Math.max(1,range)));
  }
  function loop(ms){
    requestAnimationFrame(loop);
    if(!running||document.hidden)return;
    const reduced=media.matches;
    if(reduced&&!dirty&&reaction===0&&!drag&&speech.hidden)return;
    if(ms-lastTime<1000/(drag||dirty?65:32))return;
    const dt=Math.min(2,(ms-lastTime)/16.67);lastTime=ms;
    dirty=false;
    const t=reduced?0:ms*.001;
    if(!speech.hidden&&ms-callStart>=2450)speech.hidden=true;
    if(!reduced&&ms>=nextCall&&!drag&&!document.querySelector("dialog[open]")){
      const bounds=surface.getBoundingClientRect();
      if(bounds.top<innerHeight*.72&&bounds.top+bounds.height*.3>60)call(ms);
    }
    if(reaction<ms)reaction=0;
    const happy=reaction>ms;
    const progress=section=>{
      const distance=section===section2 ? section2.offsetTop-section1.offsetTop : section1.offsetTop;
      return ease(clamp(1-section.getBoundingClientRect().top/distance));
    };
    const onPad=surface.parentElement===mobilePad;
    const targetB=preview?0:mobile.matches?(onPad?mobileProgress():0):progress(section2);
    const targetA=preview?0:mobile.matches?Number(onPad):progress(section1);
    const damp=preview||reduced||!started ? 1 : 1-Math.exp(-dt*.215);
    slide=mix(slide,targetB,damp);
    turn=mix(turn,targetA,damp);
    const b=slide,a=turn;
    if(Math.abs(b-targetB)>.001||Math.abs(a-targetA)>.001)dirty=true;
    if(keyboardMode!==(b>.65)){
      keyboardMode=b>.65;
      labelScene();
    }
    const step=reduced?1:1-Math.pow(.91,dt);
    yaw=mix(yaw,tx,step);pitch=mix(pitch,ty,step);
    if(!drag){
      if(reduced) velocity=0;
      else {
        velocity=(velocity-spin*.022*dt)*Math.pow(.82,dt);
        spin+=velocity*dt;roll*=Math.pow(.88,dt);
      }
    }
    const bob=Math.sin(t*1.52);
    if(!boot)boot=ms;
    const entry=reduced?0:Math.pow(1-clamp((ms-boot)/1150),3);
    // Docking is a function of scroll position, including when scrolling back.
    // The display retracts behind the deck while the keys rise to meet the cat.
    const dock=ease(clamp((b-.05)/.86));
    const enlarge=ease(clamp((b-.085)/.81));
    const tuck=ease(clamp((b-.065)/.30));
    const tilt=.195-.14*a+.056*b;
    rig.rotation.set(tilt+pitch+roll,-.44+.59*a-.41*b+yaw+spin+Math.sin(t*.89)*.025+entry*.82,
      -.03+.03*a-.04*b+entry*.08);
    rig.position.set(.13-.32*a+.18*b,-.18-.39*a+.52*b+bob*.069-.15*entry,0);
    if(preview){
      // A stable front view leaves the cat free to animate above the code.
      rig.rotation.set(.122,0,0);
      rig.position.set(-.23,-.35,0);
    }
    const squeeze=1-.12*Math.abs(roll)-.06*Math.abs(Math.sin(spin));
    desk.scale.setScalar((1+.018*a)*squeeze);

    const shelfY=1.65-1.08*dock;
    // Both halves of the shell meet under the paws, like a closing shutter.
    const fold=ease(clamp((b-.025)/.86));
    computer.scale.set(1-.025*fold,Math.max(.001,1-fold),1-.13*fold);
    computer.position.set(0,shelfY+.05-1.7*(1-fold),-.26*fold);
    if(preview)computer.scale.set(1.13,1.055,1);
    computer.visible=fold<.999;
    ledge.visible=dock>.02;
    ledge.scale.set(.973+.027*dock,Math.max(.001,dock),.96);
    ledge.position.set(0,shelfY,-.25*dock);
    cat.position.set(.12*b,1.70-1.08*dock+.12*Math.sin(Math.PI*b),-.25*dock);
    cat.rotation.x=-.045*dock;
    pad.position.set(.28*dock,-2.015+.98*dock,2.52-.26*dock);
    pad.rotation.x=.1+.75*dock;
    pad.scale.setScalar(1-.07*dock);
    keyboard.scale.set(1+.18*dock,1+1.15*dock,1+1.12*dock);
    keys.forEach((k,i)=>{
      k.visible=tuck<1;
      k.scale.setScalar(Math.max(.001,1-tuck));
      k.position.y=.095-(happy&&(i+Math.floor(t*13))%8===0?.077:0);
    });
    pads.forEach((m,i)=>{
      const key=m.parent;
      const size=mix(.22,.985,enlarge);
      key.scale.setScalar(size);
      key.position.x=(i%3-1)*mix(.377,1.63,enlarge);
      key.position.z=(i<3?-1:1)*mix(.1835,.813,enlarge);
      const target=i===skill?-.18:i===hoverKey?.13:0;
      key.userData.offset=mix(key.userData.offset||0,target,Math.min(1,step*1.55));
      key.position.y=.04+size*.4+enlarge*(key.userData.offset+.035);
    });
    screenDraw(a>.46?1:0,active,fold);
    // Independent, tapered movements keep the cat's resting pose continuous.
    const beat=(p,width)=>p>0&&p<width?Math.sin(Math.PI*p/width)**2:0;
    const syllable=(ms-callStart)/1000;
    const talking=reduced?0:beat(syllable,.51)+.78*beat(syllable-.58,.44);
    const petTime=(ms-petStart)/1000;
    const cuddle=reduced?Number(happy):ease(clamp(petTime/.23))*ease(clamp((1.65-petTime)/.35));
    const idle=!happy&&syllable>2.45&&!reduced;
    const doze=idle?beat(t%17.6-7.2,3.8):0;
    const stretch=idle?beat(t%13.2-4.1,2.4):0;
    const lean=beat(t%12.8-1.6,2.1)-beat(t%12.8-9.9,1.95);
    body.scale.y=1+.031*Math.sin(t*2.7)+.043*cuddle-.065*doze;
    head.position.y=.71+.021*Math.sin(t*2.7)+cuddle*.105+.058*talking-.13*doze;
    head.rotation.z=.14*cuddle+.105*lean+Math.sin(t*1.18)*.019+.07*doze;
    head.rotation.y=-yaw*1.4+.12+.115*lean;
    head.rotation.x=pitch*.8+.125*doze-.082*talking-.04*cuddle;
    const blink=Math.max(beat(t%4.81-4.54,.26),beat(t%7.4-7.03,.28));
    eyes.forEach((p,i)=>{
      const wink=i===0?beat(t%15.8-5.8,.47):0;
      const shut=Math.max(blink,clamp(doze*2),cuddle,wink);
      p.scale.y=1-.86*shut;
      p.rotation.z=cuddle*(i?-.22:.22);
      p.position.x=(i===0?-.488:.488)+.042*lean;
    });
    ears.forEach((ear,i)=>{
      const phase=t%(i?5.4:7.7)-(i?2.45:1.04);
      const twitch=beat(phase,.32)+.6*beat(phase-.31,.28);
      ear.rotation.z=(i?-1:1)*(.36*twitch+.115*talking+.19*doze);
      ear.rotation.x=-.19*twitch+.09*cuddle;
    });
    tongue.visible=mouth.visible=talking>.035;
    mouth.scale.y=tongue.scale.y=talking;
    tongue.position.y=-.298-.075*talking;
    paws.forEach((paw,i)=>{
      const knead=(.5+.5*Math.cos(t*9+Math.PI*i))*cuddle;
      const reach=stretch*(i?.28:1);
      paw.position.y=.185*knead-.125*reach;
      paw.position.z=1.43+.18*knead+.27*reach;
      paw.rotation.x=.21*knead+.32*reach;
      paw.rotation.z=(i?-1:1)*.12*reach;
    });
    const floatAside=speechOnRight&&!speech.hidden&&syllable<2.38?1:0;
    heartOffset=mix(heartOffset,floatAside,reduced?1:Math.min(1,.22*dt));
    heart.position.x=1.38+heartOffset*1.04;
    heart.position.y=1.66+Math.sin(t*2.22)*.092+.125*cuddle-.51*heartOffset;
    heart.rotation.y=.35+Math.sin(t*.95)*.16;
    heart.scale.setScalar(1+.07*Math.sin(t*4.44)+cuddle*(.29+.09*Math.sin(t*11)));
    tail.forEach((node,i)=>{
      const f=i/17, wave=Math.sin(t*2.2+f*2.3)*(1-.8*doze)+.5*cuddle*Math.sin(t*6+f*2);
      node.position.set(1.46+Math.min(1,i*.18)*.85+.88*Math.pow(f,3)+.19*wave*f,
        .58-i*.208+Math.min(i,4)*.17+Math.pow(f,6)*1.13+.34*wave*f*f,
        -.18+f*.79+.29*Math.sin(t*1.9+f*4)*f);
    });

    renderer.render(scene,camera);
    placeSpeech();
    if(!started){surface.tabIndex=preview?-1:0;tv.classList.toggle("rendered",!!preview);mount.classList.add("ready");started=true;}
  }
  surface.addEventListener("webglcontextlost",e=>{e.preventDefault();surface.tabIndex=-1;tv.classList.remove("rendered");mount.classList.remove("ready");running=false;});
  surface.addEventListener("webglcontextrestored",()=>{running=true;dirty=true;started=false;});
  requestAnimationFrame(loop);
}
