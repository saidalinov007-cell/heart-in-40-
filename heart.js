"use strict";

// Каждая строка содержит фразу и название языка.
const messages = [
  ["Я тебя люблю","Русский"], ["I love you","Английский"],
  ["Je t’aime","Французский"], ["Ti amo","Итальянский"],
  ["Te amo","Испанский"], ["Ich liebe dich","Немецкий"],
  ["Eu te amo","Португальский"], ["Seni seviyorum","Турецкий"],
  ["Мен сені сүйемін","Казахский"], ["Мен сени сүйөм","Кыргызский"],
  ["Men seni sevaman","Узбекский"], ["Ман туро дӯст медорам","Таджикский"],
  ["Я тебе кохаю","Украинский"], ["Я цябе кахаю","Белорусский"],
  ["Kocham cię","Польский"], ["Miluji tě","Чешский"],
  ["Ľúbim ťa","Словацкий"], ["Обичам те","Болгарский"],
  ["Volim te","Хорватский"], ["Te iubesc","Румынский"],
  ["Szeretlek","Венгерский"], ["Σ’ αγαπώ","Греческий"],
  ["Ik hou van je","Нидерландский"], ["Jag älskar dig","Шведский"],
  ["Jeg elsker dig","Датский"], ["Jeg elsker deg","Норвежский"],
  ["Rakastan sinua","Финский"], ["Ma armastan sind","Эстонский"],
  ["Es tevi mīlu","Латышский"], ["Aš tave myliu","Литовский"],
  ["愛してる","Японский"], ["我爱你","Китайский"],
  ["사랑해","Корейский"], ["أحبك","Арабский"],
  ["دوستت دارم","Персидский"], ["אני אוהב אותך","Иврит"],
  ["Aku cinta kamu","Индонезийский"], ["Nakupenda","Суахили"],
  ["Mən səni sevirəm","Азербайджанский"], ["T’estimo","Каталанский"]
];

const canvas = document.querySelector("canvas");
const ctx = canvas.getContext("2d");
const footer = document.querySelector("footer");
const pause = document.querySelector("#pause");
const tau = Math.PI * 2;
const random = Math.random;
let w, h, radius, points;
let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
let time = paused ? 3 : 0, burst = paused ? -10 : -2.55;
let yaw = 0, pitch = 0, drag = null, last = performance.now();

// Готовим текст со свечением один раз, затем меняем его размер и прозрачность.
const sprites = messages.map(([text], index) => {
  const tile = document.createElement("canvas");
  const brush = tile.getContext("2d");
  const font = "italic 36px Georgia, serif";
  brush.font = font;
  tile.width = Math.ceil(brush.measureText(text).width) + 44;
  tile.height = 80;
  brush.font = font;
  brush.textBaseline = "middle";
  brush.fillStyle = ["#fff3df","#ff7491","#ffbecb","#ff405f","#ff96ac"][index % 5];
  brush.shadowColor = "#ff315e";
  brush.shadowBlur = 10;
  brush.fillText(text, 22, 40);
  return tile;
});

const stars = Array.from({length:420}, () => [random(), random(), random()]);
function resize() {
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  const dpi = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(w*dpi);
  canvas.height = Math.round(h*dpi);
  ctx.setTransform(dpi,0,0,dpi,0,0);
  radius = Math.min(w*.396, h*.357);
  points = [];
  // Горизонтальные кольца образуют объём. Вырез сверху зависит от x.
  const rows = radius < 200 ? 33 : 48;
  for (let j=0; j<rows; j++) {
    const t = (j+.5)/rows;
    const width = Math.pow(Math.sin(Math.PI*Math.pow(t,.68)),.72);
    const count = Math.ceil(width*rows*.54);
    for (let k=0; k<count; k++) {
      const a = tau*(k + random()*.4 + j*.38)/count;
      const x = Math.cos(a)*width;
      const y = 1.82*t-.91 + .43*Math.exp(-Math.abs(x)*3.8 - t*3.6);
      const z = .53*width*Math.sin(a);
      points.push({x,y,z, tile:sprites[Math.floor(random()*sprites.length)],
        size:(.65+random()*.72)*1.47/rows,
        dx:random()*2-1, dy:random()*2-1, dz:random()*2-1, delay:random()*.6});
    }
  }
  render();
}

const smooth = x => {
  x = Math.max(0,Math.min(1,x));
  return x*x*(3-2*x);
};

function render() {
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle = "#ffbdca";
  for (const [x,y,s] of stars) {
    ctx.globalAlpha = .22+.17*Math.sin(time*1.3+x*80);
    ctx.fillRect(x*w,(y*h+time*(1+s*3))%h,.5+s*1.2,.5+s*1.2);
  }
  const angle = yaw + .48*Math.sin(time*.48);
  const tilt = pitch + .09*Math.sin(time*.75);
  const beat = 1 + .027*Math.pow(Math.max(0,Math.sin(time*4.4)),6);
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const c = Math.cos(tilt), s = Math.sin(tilt);
  // Поворот по двум осям, разлёт и перспективная проекция.
  for (const p of points) {
    const age = time-burst-p.delay;
    const scatter = smooth(age/.85)*(1-smooth((age-1.9)/1.65));
    const x = p.x*cos + p.z*sin;
    const z = p.z*cos - p.x*sin;
    const y = p.y*c - z*s;
    p.depth = (z*c + p.y*s)*(1-scatter) + p.dz*scatter*2;
    const zoom = 4/(4-p.depth);
    p.left = w*.5 + zoom*(x*radius*beat + p.dx*w*.69*scatter);
    p.top = h*.455 + zoom*(y*radius*beat + p.dy*h*.69*scatter);
    p.scale = radius*p.size*zoom/36;
    p.alpha = Math.min(1,.13 + .84*smooth((p.depth+.2)/.65) + scatter*.24);
  }
  points.sort((a,b)=>a.depth-b.depth);
  for (const p of points) {
    const tw = p.tile.width*p.scale, th = p.tile.height*p.scale;
    ctx.globalAlpha = p.alpha;
    ctx.drawImage(p.tile,p.left-tw/2,p.top-th/2,tw,th);
  }
  ctx.globalAlpha = 1;
  const [phrase,language] = messages[Math.floor(time/4)%messages.length];
  if (footer.dataset.language !== language) {
    document.querySelector("#phrase").textContent = phrase;
    document.querySelector("#language").textContent = language;
    footer.dataset.language = language;
  }
  footer.style.opacity = paused ? 1 : Math.min(1,(4-time%4)*3.2);
}

function animate(now) {
  const dt = Math.min(.14,(now-last)/1000);
  last = now;
  if (!paused) {
    time += dt;
    render();
  }
  requestAnimationFrame(animate);
}
function setPaused(value) {
  paused = value;
  pause.classList.toggle("stopped",paused);
  pause.title = paused ? "Продолжить" : "Пауза";
  pause.setAttribute("aria-label",pause.title);
  render();
}
function scatterWords() {
  if (paused) setPaused(false);
  if (time-burst > 3.95) burst = time;
}
pause.onclick = () => setPaused(!paused);
canvas.onpointerdown = e => {
  if (!e.isPrimary) return;
  canvas.setPointerCapture(e.pointerId);
  drag = {x:e.clientX,y:e.clientY,yaw,pitch,moved:false};
};
canvas.onpointermove = e => {
  if (!drag || !e.isPrimary) return;
  const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
  if (Math.hypot(dx,dy)>5) drag.moved = true;
  if (!drag.moved) return;
  yaw = drag.yaw + dx/radius*1.6;
  pitch = Math.max(-1.3,Math.min(1.3,drag.pitch-dy/radius));
  if (paused) render();
};
canvas.onpointerup = e => {
  if (!e.isPrimary) return;
  if (drag && !drag.moved) scatterWords();
  drag = null;
};
canvas.onpointercancel = () => drag = null;
canvas.onkeydown = e => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    scatterWords();
  }
};
window.addEventListener("resize",resize);
resize();
setPaused(paused);
requestAnimationFrame(animate);

