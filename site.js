"use strict";

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
const root = document.documentElement;
const theme = $("#theme");
const lang = $("#lang");
const menu = $("#menu");
const nav = $("#nav");
const dialog = $("#detail");


$$("[data-link]").forEach(link => {
  const url = profile[link.dataset.link];
  if (url) link.href = url;
  if (link.dataset.link === "telegram") link.hidden = !url;
});

function savePreference(key, value) {
  try { localStorage.setItem("drain." + key, value); } catch {}
}
theme.setAttribute("aria-pressed", root.dataset.theme === "light");
theme.onclick = () => {
  const light = root.dataset.theme !== "light";
  root.dataset.theme = light ? "light" : "dark";
  theme.setAttribute("aria-pressed", light);
  savePreference("arcade.theme", root.dataset.theme);
};


const rtl = new Set(["ar","fa","he","ur"]);
const dictionaries=window.portfolioLanguages;
const t = key => dictionaries[root.lang][key];
window.drainText = t;
const languagePanel=$("#languages"), list=$("#language-list"), search=$("#find-language");
const normalize=value=>value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
const names=locale=>{
  try{return new Intl.DisplayNames([locale],{type:"language"});}catch{return null;}
};
const english=names("en");
for (const [code,dict] of Object.entries(dictionaries)) {
  const button = document.createElement("button");
  button.type="button";
  button.dataset.language=code;
  const badge=document.createElement("small");
  badge.textContent=code.toUpperCase();
  const title=document.createElement("span");
  title.dir="auto";
  title.lang=code;
  title.textContent=dict.language;
  button.append(badge,title);
  button.onclick=()=>{
    setLanguage(code);
    savePreference("lang",code);
    toggleLanguages(false,true);
  };
  list.append(button);
}
function setLanguage(code) {
  if(!Object.prototype.hasOwnProperty.call(dictionaries,code))code="ru";
  root.lang=code;
  root.dir=rtl.has(code)?"rtl":"ltr";
  document.title="drain - Portfolio";
  $('meta[name="description"]').content=t("meta");
  search.placeholder=t("findLanguage");
  const translated=names(code);
  for(const item of list.children){
    const value=item.dataset.language;
    item.setAttribute("aria-current",String(value===code));
    item.dataset.filter=normalize([value,dictionaries[value].language,english?.of(value),translated?.of(value)].join(" "));
  }
  $("#lang-code").textContent=code.toUpperCase();
  $$("[data-i18n]").forEach(el=>el.textContent=t(el.dataset.i18n));
  $$("[data-aria]").forEach(el=>el.setAttribute("aria-label",t(el.dataset.aria)));
  $$("[data-alt]").forEach(el=>el.alt=t(el.dataset.alt));
  $(".model-box").dataset.hint=t("rotate");
}
let initialLanguage="ru";
try {initialLanguage=localStorage.getItem("drain.lang")||"ru";} catch {}
setLanguage(initialLanguage);
function showNav(open) {
  menu.setAttribute("aria-expanded", open);
  nav.classList.toggle("open", open);
}
function filterLanguages(){
  const query=normalize(search.value);
  let count=0;
  for(const item of list.children){
    item.hidden=!item.dataset.filter.includes(query);
    if(!item.hidden)count++;
  }
  $("#match-count").textContent=String(count).padStart(2,"0");
  $("#no-language").hidden=count>0;
  list.scrollTop=0;
}
function toggleLanguages(open,restore=false){
  lang.setAttribute("aria-expanded",String(open));
  languagePanel.hidden=!open;
  if(open){
    showNav(false);
    search.value="";
    filterLanguages();
    const active=list.querySelector('[aria-current="true"]');
    list.scrollTop=active.offsetTop-(list.clientHeight-active.clientHeight)/2;
    if(!matchMedia("(pointer:coarse)").matches)search.focus({preventScroll:true});
  }else if(restore)lang.focus({preventScroll:true});
}
lang.onclick=()=>toggleLanguages(languagePanel.hidden);
search.oninput=filterLanguages;
languagePanel.onkeydown=e=>{
  const choices=[...list.querySelectorAll("button:not([hidden])")];
  const index=choices.indexOf(e.target);
  if(e.target===search&&e.key==="Enter"){e.preventDefault();choices[0]?.click();return;}
  if(e.target===search&&e.key!=="ArrowDown")return;
  const direction={ArrowDown:2,ArrowUp:-2,ArrowRight:1,ArrowLeft:-1}[e.key];
  if(!direction)return;
  e.preventDefault();
  const next=index<0?0:index+direction;
  if(next<0)search.focus();else choices[Math.min(next,choices.length-1)]?.focus();
};
document.addEventListener("pointerdown",e=>{
  if(!languagePanel.hidden&&!e.target.closest(".language"))toggleLanguages(false);
});
menu.onclick = () => showNav(!nav.classList.contains("open"));
document.addEventListener("click", event => {
  if (!event.target.closest("#menu")) showNav(false);
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if(!languagePanel.hidden){event.preventDefault();toggleLanguages(false,true);}
  if (nav.classList.contains("open")) { showNav(false); menu.focus(); }
});
document.addEventListener("focusin", event => {
  if(!languagePanel.hidden&&!event.target.closest(".language"))toggleLanguages(false);
  if (!event.target.closest("#menu,nav")) showNav(false);
});
menu.addEventListener("click", () => {
  if (nav.classList.contains("open")) nav.querySelector("a").focus();
});

const all = $("#all");
all.onclick = () => {
  const expand = $("#portfolio").hidden;
  $("#portfolio").hidden = !expand;
  all.setAttribute("aria-expanded", expand);
  all.firstElementChild.hidden = expand;
  all.children[1].hidden = !expand;

};

$$("[data-open]").forEach(button => button.onclick = () => {
  const section = document.getElementById(button.dataset.open);
  $$("dialog section").forEach(el => el.hidden = el !== section);
  $("#dialog-title").textContent = section.id==="notes" ? t("notes") : section.dataset.title;
  if (nav.classList.contains("open")) menu.focus();
  if (!dialog.open) dialog.showModal();
  $("#close").focus();
  dialog.scrollTop = 0;
});
$("#close").onclick = () => dialog.close();
dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });

// The drawing stays at its native resolution until export.
const canvas = $(".drawing canvas");
const ctx = canvas.getContext("2d");
const swatches = $$(".swatch");
let colour = "#181815";
function clearCanvas() {
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}
function paint(x, y, ink = colour) {
  ctx.fillStyle = ink;
  ctx.fillRect(x, y, 1, 1);
}
clearCanvas();
const cat = [
  "#.......#",
  "##.....##",
  "#########",
  "#########",
  "##.###.##",
  "##.###.##",
  "#########",
  ".#######."
];
cat.forEach((row, y) => [...row].forEach((value, x) => {
  if (value === "#") paint(x + 3, y + 4);
}));
paint(7, 10, "#f24b24");
swatches.forEach(button => button.onclick = () => {
  colour = button.style.getPropertyValue("--paint");
  swatches.forEach(el => el.setAttribute("aria-pressed", el === button));
});
$("#clear").onclick = clearCanvas;

let last;
function draw(event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((event.clientX - rect.left) * 16 / rect.width);
  const y = Math.floor((event.clientY - rect.top) * 16 / rect.height);
  const [x0, y0] = last || [x, y];
  const steps = Math.max(1, Math.abs(x-x0), Math.abs(y-y0));
  for (let i = 1; i <= steps; i++) {
    paint(Math.round(x0 + (x-x0)*i/steps), Math.round(y0 + (y-y0)*i/steps));
  }
  last = [x, y];
}
canvas.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  canvas.setPointerCapture(event.pointerId);
  last = null;
  draw(event);
};
canvas.onpointermove = event => {
  if (canvas.hasPointerCapture(event.pointerId)) draw(event);
};
let cursorX = 0, cursorY = 0;
canvas.onkeydown = event => {
  switch (event.key) {
    case "ArrowUp": cursorY = (cursorY + 15) % 16; break;
    case "ArrowDown": cursorY = (cursorY + 1) % 16; break;
    case "ArrowLeft": cursorX = (cursorX + 15) % 16; break;
    case "ArrowRight": cursorX = (cursorX + 1) % 16; break;
    case " ": paint(cursorX, cursorY); break;
    default: return;
  }
  event.preventDefault();
  canvas.parentElement.style.setProperty("--x", cursorX);
  canvas.parentElement.style.setProperty("--y", cursorY);
};
$("#save").onclick = event => {
  const output = document.createElement("canvas");
  output.width = output.height = 512;
  const context = output.getContext("2d");
  context.imageSmoothingEnabled = false;
  context.drawImage(canvas, 0, 0, 512, 512);
  event.currentTarget.href = output.toDataURL("image/png");
};

const sections = [$(".hero"), $("#projects"), $("#about")];
const navLinks = [$('#nav [href="#top"]'), $('#nav [href="#projects"]'), $('#nav [href="#about"]')];
function updateSection(){
  const last = window.scrollY + innerHeight >= document.documentElement.scrollHeight-4;
  const current = sections[2].getBoundingClientRect().top < innerHeight*.42 || last ? 2 :
    sections[1].getBoundingClientRect().top < innerHeight*.42 ? 1 : 0;
  navLinks.forEach((link,i)=>{
    link.classList.toggle("active",i===current);
    if(i===current) link.setAttribute("aria-current","location");
    else link.removeAttribute("aria-current");
  });
}
window.addEventListener("scroll",updateSection,{passive:true});
window.addEventListener("resize",updateSection);
updateSection();
const observer = new IntersectionObserver(items=>{
  for(const item of items) if(item.isIntersecting){
    item.target.classList.add("enter");
    observer.unobserve(item.target);
  }
},{threshold:.17});
$$(".content").forEach(el=>observer.observe(el));

$$(".skill").forEach(button=>button.onclick=()=>{
  $$(".skill").forEach(other=>other.setAttribute("aria-pressed",button===other));
});
for (const [x,y,size,delay] of [[11,27,19,1],[85,14,13,2],[92,47,19,.4],[61,9,10,1.3],[6,64,12,.1],[84,83,15,.8],[18,82,8,.35],[28,14,7,.6],[96,66,8,.45],[3,43,6,.22]]){
  const star=document.createElement("i");
  Object.assign(star.style,{left:x+"%",top:y+"%",width:size+"px",height:size+"px",animationDelay:-delay+"s"});
  $(".sparkles").appendChild(star);
}

let audioContext;
function chime(freq,offset=0){
  if (!window.AudioContext) return;
  try {
    audioContext??=new AudioContext();
    if(audioContext.state==="suspended")audioContext.resume().catch(()=>{});
  } catch {return;}
  const at=audioContext.currentTime+offset;
  const osc=audioContext.createOscillator(),gain=audioContext.createGain();
  osc.type="triangle"; osc.frequency.value=freq;
  gain.gain.setValueAtTime(.0001,at);
  gain.gain.exponentialRampToValueAtTime(.062,at+.009);
  gain.gain.exponentialRampToValueAtTime(.0001,at+.19);
  osc.connect(gain);gain.connect(audioContext.destination);
  osc.start(at);osc.stop(at+.2);
}
document.addEventListener("click",event=>{
  if(!event.isTrusted)return;
  if(event.target.closest("#model")){chime(658);chime(988,.11);}
  else if(event.target.closest(".skill")) chime([392,440,523,587,659,784][[...$$(".skill")].indexOf(event.target)]);
  else if(event.target.closest("button,a,summary"))chime(520);
});

$$("[data-skill]").forEach(link=>link.addEventListener("click",()=>{
  $$(".skill")[Number(link.dataset.skill)].click();
}));
