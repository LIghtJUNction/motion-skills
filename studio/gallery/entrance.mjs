// Original exhibition scenes for this repository. Time is measured in seconds.
const W = 1200, H = 720, TAU = Math.PI * 2;
const phase = t => TAU * t / 6;
function fill(c, color) { c.fillStyle = color; c.fillRect(0, 0, W, H); }
function text(c, value, x, y, size, color, weight = 500, align = 'left', mono = false) {
  c.font = weight + ' ' + size + 'px "' + (mono ? 'Gallery Mono' : 'Gallery Sans') + '"';
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(value, x, y);
}
function line(c, x1, y1, x2, y2, color, width = 1) {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function circle(c, x, y, r, color) { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function round(c, x, y, w, h, r, color) { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }

export function entrance(c, t) {
  fill(c, '#080a10');
  const p = phase(t);
  // A continuously breathing typographic aperture, rather than a stock product object.
  for (let j = 0; j < 8; j++) {
    c.strokeStyle = ['#91f9cc', '#67becd', '#8b7ee8', '#cf7bc5'][Math.floor(j / 2)];
    c.globalAlpha = 0.3 + (j % 2) / 6; c.lineWidth = 2;
    c.beginPath();
    for (let k = 0; k <= 200; k++) {
      const u = k / 200 * TAU, r = 166 + j * 35.5;
      const x = 600 + Math.cos(u) * r * 1.52;
      const y = 350 + Math.sin(u) * r * 0.65 + 35 * Math.sin(3 * u + p + j * 0.09);
      if (!k) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath(); c.stroke();
  }
  c.globalAlpha = 1;
  text(c, 'MOTION', 600, 302, 166, '#f4f5f0', 800, 'center');
  text(c, 'SKILLS', 600, 467, 166, '#f4f5f0', 800, 'center');
  text(c, 'A COLLECTION OF CREATIVE POSSIBILITIES', 600, 86, 27, '#bac5c8', 400, 'center');
  text(c, '让每个想法，找到自己的运动方式', 600, 578, 38, '#d4e2df', 400, 'center');
  text(c, 'Enter the collection  ↗', 600, 657, 31, '#a7f5cf', 500, 'center');
}

export function install(c, t) {
  fill(c, '#f5f3ec');
  const p = phase(t);
  text(c, 'Start with a spark.', 55, 145, 94, '#181d24', 700);
  text(c, '先安装一个主技能', 58, 211, 38, '#5c625f', 400);
  const command = ['npx skills add \\', 'LIghtJUNction/motion-skills \\', '--skill motion-skills --global'];
  round(c, 52, 255, 1096, 266, 16, '#e6e8e0');
  const yy = [326, 406, 480];
  for (let i = 0; i < command.length; i++) {
    text(c, command[i], 88, yy[i], i === 1 ? 48 : 48, '#172823', 500, 'left', true);
  }
  // A bounded pulse travels along the command's underline; the command remains readable.
  line(c, 58, 562, 1142, 562, '#c8cdc3', 2);
  const x = 600 + 520 * Math.sin(p);
  round(c, x - 22, 554, 44, 16, 8, '#33775c');
  text(c, 'Click for copyable commands  ↗', 58, 634, 37, '#172823', 500);
  text(c, '点击获取命令与使用方法', 58, 686, 30, '#5c625f', 400);
}

export function causality(c, t) {
  fill(c, '#112c40');
  const p = phase(t);
  text(c, 'See the cause.', 55, 143, 92, '#eff7f1', 700);
  text(c, '同一个时钟，让输入与结果对应', 58, 205, 37, '#adc8d3', 400);
  const x0 = 76, x1 = 1124, anchor = 600;
  for (let x = 100; x < 1200; x += 50) line(c, x, 260, x, 530, '#1b3b50');
  for (let y = 280; y <= 530; y += 50) line(c, x0, y, x1, y, '#1b3b50');
  const signal = x => Math.sin((x - anchor) / 120 + p);
  const y = x => 405 - signal(x) * 90;
  line(c, x0, 405, x1, 405, '#426578', 1.5);
  c.strokeStyle = '#a1d4dd'; c.lineWidth = 3; c.beginPath();
  for (let x = x0; x <= x1; x += 3) { if (x === x0) c.moveTo(x, y(x)); else c.lineTo(x, y(x)); }
  c.stroke();
  c.strokeStyle = '#edb879'; c.lineWidth = 5; c.beginPath();
  for (let x = x0; x <= anchor; x += 3) { if (x === x0) c.moveTo(x, y(x)); else c.lineTo(x, y(x)); }
  c.stroke();
  line(c, anchor, 270, anchor, 535, '#8db3bd', 1.5);
  circle(c, anchor, y(anchor), 10, '#ffe3ae');
  circle(c, anchor, y(anchor), 4, '#173448');
  const ly = y(anchor) < 380 ? y(anchor) + 65 : y(anchor) - 38;
  line(c, anchor + 12, y(anchor), 715, ly, '#ffe3ae', 1.5);
  text(c, 'y = sin(x)', 727, ly + 12, 34, '#ffe3ae', 500, 'left', true);
  text(c, 'MATHEMATICAL STUDY · 数学模型', 58, 588, 28, '#adc8d3', 400);
  text(c, 'Explore causal motion  ↗', 58, 666, 38, '#eff7f1', 500);
}

export function director(c, t) {
  fill(c, '#e8e9e6');
  text(c, 'One brief. Your film.', 55, 140, 88, '#18201f', 700);
  text(c, '一个入口，按内容选择与组合', 58, 203, 38, '#596663', 400);
  const nodes = [{x:580,y:299,label:'Form'}, {x:580,y:410,label:'Rhythm'}, {x:580,y:521,label:'Focus'}];
  const start = {x:320,y:410}, end = {x:954,y:410};
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i], color = ['#2b7568','#735bb1','#b55d39'][i];
    c.lineWidth = 2.5; c.strokeStyle = '#9baaa3'; c.beginPath();
    c.moveTo(start.x, start.y); c.bezierCurveTo(410,410,420,n.y,490,n.y); c.stroke();
    c.beginPath(); c.moveTo(670,n.y); c.bezierCurveTo(790,n.y,800,410,end.x,410); c.stroke();
    round(c, 490,n.y-37,180,74,37,'#fafaf5'); text(c,n.label,n.x,n.y+14,38,color,500,'center');
    const q = ((t/6 + i/3) % 1);
    const u = q < .5 ? q * 2 : (q - .5) * 2, v = 1 - u;
    const bezier = (a,b,cc,d) => v*v*v*a + 3*v*v*u*b + 3*v*u*u*cc + u*u*u*d;
    const ax = q < .5 ? bezier(start.x,410,420,490) : bezier(670,790,800,end.x);
    const ay = q < .5 ? bezier(410,410,n.y,n.y) : bezier(n.y,n.y,410,410);
    c.globalAlpha = Math.sin(Math.PI*u); circle(c,ax,ay,7,color); c.globalAlpha = 1;
  }
  round(c, 58, 354, 262, 112, 20, '#18201f'); text(c,'Your idea',189,425,43,'#f7f7ef',600,'center');
  const p=phase(t);
  c.save(); c.translate(992,410); c.rotate(0.1*Math.sin(p));
  for (let i=0;i<6;i++) {
    c.save(); c.rotate(i*Math.PI/3 + 0.12*Math.sin(p));
    round(c,-20,-105,40,98,20,['#367b6c','#9276be','#df855e'][i%3]); c.restore();
  }
  circle(c,0,0,18,'#18201f'); c.restore();
  text(c, '$motion-skills  +  your brief', 58, 609, 36, '#18201f',500,'left',true);
  text(c, 'Explore the director  ↗',58,677,34,'#52635b',500);
}

export function studio(c, t) {
  fill(c, '#e9b77f');
  const p=phase(t);
  c.save(); c.translate(990,138); c.rotate(p/4 + Math.sin(p)*.12);
  // Eight-fold geometry means the endpoint matches after a quarter-turn.
  for(let j=0;j<8;j++) {
    c.save();c.rotate(j*Math.PI/4);round(c,-18,-118,36,104,18,'#3b364b');c.restore();
  }
  c.restore();
  text(c,'MAKE',55,230,150,'#272432',800);
  text(c,'IT YOURS.',55,388,150,'#272432',800);
  text(c,'Create a skill. Share a new language.',58,497,44,'#41374b',500);
  text(c,'把新的运动语言，带进这座展厅',58,557,37,'#655348',400);
  line(c,58,603,1142,603,'#c79666',1.5);
  text(c,'Open the studio  ↗',58,674,40,'#272432',600);
  text(c,'OPEN SOURCE / MIT',1142,674,26,'#655348',400,'right');
}
