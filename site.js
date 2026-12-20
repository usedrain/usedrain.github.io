"use strict";

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
const root = document.documentElement;
const theme = $("#theme");
const lang = $("#lang");
const menu = $("#menu");
const nav = $("#nav");
const dialog = $("#detail");
const languages = $("#languages");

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

const translated = [
  ...Array.from($$("[data-en]"), el => ({el, ru: el.textContent, en: el.dataset.en})),
  ...Array.from($$("[data-label]"), el => ({el, attr: "aria-label", ru: el.ariaLabel, en: el.dataset.label})),
  ...Array.from($$("[data-alt]"), el => ({el, attr: "alt", ru: el.alt, en: el.dataset.alt}))
];
function setLanguage(code) {
  root.lang = code;
  document.title = code === "en" ? "drain — Developer" : "drain — Разработчик";
  $("#lang span").textContent = code.toUpperCase();
  for (const item of translated) {
    if (item.attr) item.el.setAttribute(item.attr, item[code]);
    else item.el.textContent = item[code];
  }
  $$("[data-language]").forEach(el => el.setAttribute("aria-current", el.dataset.language === code));
}
let initialLanguage = "ru";
try { if (localStorage.getItem("drain.lang") === "en") initialLanguage = "en"; } catch {}
setLanguage(initialLanguage);

function showLanguages(open) {
  lang.setAttribute("aria-expanded", open);
  languages.hidden = !open;
}
function showNav(open) {
  menu.setAttribute("aria-expanded", open);
  nav.classList.toggle("open", open);
}
lang.onclick = () => showLanguages(languages.hidden);
menu.onclick = () => showNav(!nav.classList.contains("open"));
$$("[data-language]").forEach(button => button.onclick = () => {
  setLanguage(button.dataset.language);
  savePreference("lang", root.lang);
  showLanguages(false);
  lang.focus();
});
document.addEventListener("click", event => {
  if (!event.target.closest(".language")) showLanguages(false);
  if (!event.target.closest("#menu")) showNav(false);
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (nav.classList.contains("open")) { showNav(false); menu.focus(); }
  if (!languages.hidden) { showLanguages(false); lang.focus(); }
});
document.addEventListener("focusin", event => {
  if (!event.target.closest(".language")) showLanguages(false);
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
  $("#count").textContent = expand ? "04" : "03";
};

$$("[data-open]").forEach(button => button.onclick = () => {
  const section = document.getElementById(button.dataset.open);
  $$("dialog section").forEach(el => el.hidden = el !== section);
  $("#dialog-title").textContent = root.lang === "en" && section.dataset.englishTitle
    ? section.dataset.englishTitle : section.dataset.title;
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
const sound=$("#sound");
const compactLayout=matchMedia("(max-width: 800px)");
function positionSound() {
  (compactLayout.matches ? nav : $(".hud")).appendChild(sound);
}
positionSound();
compactLayout.addEventListener("change",positionSound);
function chime(freq,offset=0){
  if(sound.getAttribute("aria-pressed")!=="true"||!audioContext)return;
  const at=audioContext.currentTime+offset;
  const osc=audioContext.createOscillator(),gain=audioContext.createGain();
  osc.type="triangle"; osc.frequency.value=freq;
  gain.gain.setValueAtTime(.0001,at);
  gain.gain.exponentialRampToValueAtTime(.12,at+.009);
  gain.gain.exponentialRampToValueAtTime(.0001,at+.19);
  osc.connect(gain);gain.connect(audioContext.destination);
  osc.start(at);osc.stop(at+.2);
}
sound.onclick=()=>{
  audioContext??=new AudioContext();
  audioContext.resume();
  sound.setAttribute("aria-pressed",sound.getAttribute("aria-pressed")!=="true");
  chime(523);chime(784,.07);
};
document.addEventListener("click",event=>{
  if(event.target.closest("#sound"))return;
  if(event.target.closest("#model")){chime(658);chime(988,.11);}
  else if(event.target.closest(".skill")) chime([392,440,523,587,659,784][[...$$(".skill")].indexOf(event.target)]);
  else if(event.target.closest("button,a,summary"))chime(520);
});

$$("[data-skill]").forEach(link=>link.addEventListener("click",()=>{
  $$(".skill")[Number(link.dataset.skill)].click();
}));
