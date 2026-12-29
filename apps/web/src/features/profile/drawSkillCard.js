import i18n from '../../i18n.js';

// Paylaşılacak görsel tarayıcıda çizilir; sunucuya gönderilmez ve herkese açık bir sayfa oluşturmaz.
export const CARD = { width: 1080, height: 1350 };
const FONT = '"Instrument Sans", system-ui, sans-serif';
const NAVY = '#15213e';
const PAPER = '#f6f5ef';
const TEAL = '#147a6c';
const M = 73;
const SPLIT = 835;

const font = (size, weight = 600) => `${weight} ${size}px ${FONT}`;

function cut(context, text, width) {
  let value = text;
  while (context.measureText(value).width > width && value.length > 1) value = `${value.replace(/…$/, '').slice(0, -1).trimEnd()}…`;
  return value;
}

/** Sığan en büyük yazı boyunu seçer; en küçük boyda da sığmayan yazı iki satıra bölünür. */
function fitted(context, text, x, y, width, size, smallest) {
  let current = size;
  context.font = font(current);
  while (context.measureText(text).width > width && current > smallest) { current -= 2; context.font = font(current); }
  if (context.measureText(text).width <= width) { context.fillText(text, x, y - (size - current) * 0.35); return; }
  const words = text.split(/\s+/);
  let first = words.shift();
  while (words.length && context.measureText(`${first} ${words[0]}`).width <= width) first = `${first} ${words.shift()}`;
  const middle = y - size * 0.35;
  context.fillText(cut(context, first, width), x, words.length ? middle - smallest * 0.22 : middle + smallest * 0.35);
  if (words.length) context.fillText(cut(context, words.join(' '), width), x, middle + smallest * 0.92);
}

function logo(c, x, y, height) {
  c.save(); c.translate(x, y); c.scale(height / 167, height / 167); c.translate(-110, -112);
  c.strokeStyle = '#fff'; c.lineWidth = 21; c.lineJoin = 'round'; c.stroke(new Path2D('M126 263.5V122.8H174.2A39 39 0 0 1 174.2 200.8H156'));
  [[156, 201, 15.8, '#e8a23b'], [125.8, 263.5, 15.4, '#2f9e90'], [125.8, 263.5, 5.9, NAVY]].forEach(([cx, cy, r, color]) => { c.fillStyle = color; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill(); });
  c.restore();
}

/** Dalgalı kenarlı onay mührü. */
function seal(c, x, y, radius) {
  c.fillStyle = TEAL; c.beginPath();
  for (let step = 0; step <= 360; step++) {
    const angle = step / 180 * Math.PI;
    const r = radius * (0.955 + 0.045 * Math.cos(angle * 16));
    c.lineTo(x + Math.sin(angle) * r, y - Math.cos(angle) * r);
  }
  c.closePath(); c.fill();
  if (radius > 40) { c.strokeStyle = '#a9ddd1'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, radius * 0.785, 0, Math.PI * 2); c.stroke(); }
  c.strokeStyle = '#fff'; c.lineWidth = radius * 0.19; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x - radius * 0.39, y + radius * 0.01); c.lineTo(x - radius * 0.1, y + radius * 0.29); c.lineTo(x + radius * 0.42, y - radius * 0.31); c.stroke();
}

/* Tepe çizgisi: top, yolun en yüksek noktasında durur. */
const HILL = [[0, 643], [259, 743], [809, 570], [1080, 674]];
function ridge(x) {
  const at = HILL.findIndex((point, index) => index && x <= point[0]);
  const [ax, ay] = HILL[at - 1]; const [bx, by] = HILL[at];
  if (at === 1) return by - (by - ay) * ((bx - x) / bx) ** 1.7;
  if (at === 3) return ay + (by - ay) * ((x - ax) / (bx - ax)) ** 1.8;
  return ay + (by - ay) * (1 - Math.cos((x - ax) / (bx - ax) * Math.PI)) / 2;
}
const far = (x) => 584 - 66 * Math.cos((x - 184) / 1080 * Math.PI * 2);

function curve(c, line) { c.beginPath(); for (let x = 0; x <= CARD.width; x += 6) c.lineTo(x, line(x)); }

function landscape(c) {
  c.save(); c.beginPath(); c.rect(0, 0, CARD.width, SPLIT); c.clip();
  c.lineWidth = 1.6; c.strokeStyle = '#445a83';
  for (let row = 0; row < 32; row++) { curve(c, (x) => far(x) + row * (8.6 - 1.7 * Math.sin(x / CARD.width * Math.PI))); c.stroke(); }
  // Öndeki tepe arkadakini örter.
  curve(c, ridge); c.lineTo(CARD.width, SPLIT); c.lineTo(0, SPLIT); c.closePath(); c.fillStyle = NAVY; c.fill();
  const green = c.createLinearGradient(0, 570, 0, SPLIT);
  green.addColorStop(0, '#58cdb9'); green.addColorStop(0.6, '#43a898'); green.addColorStop(1, '#2f7a75');
  c.strokeStyle = green; c.lineWidth = 2.3;
  for (let row = 1; row < 60; row++) { curve(c, (x) => ridge(x) + row * (7 - 1.6 * Math.cos((x - 809) / CARD.width * Math.PI * 2) ** 2 - (x > 809 ? 2.4 * ((x - 809) / 271) ** 2 : 0))); c.stroke(); }
  c.strokeStyle = PAPER; c.lineWidth = 9; curve(c, ridge); c.stroke();
  const shade = c.createRadialGradient(809, 571, 8, 809, 571, 96);
  shade.addColorStop(0, 'rgba(21,33,62,.92)'); shade.addColorStop(0.5, 'rgba(21,33,62,.5)'); shade.addColorStop(1, 'rgba(21,33,62,0)');
  c.strokeStyle = shade; c.lineWidth = 10; curve(c, ridge); c.stroke();
  c.restore();
  const ball = c.createRadialGradient(776, 453, 4, 800, 478, 96);
  ball.addColorStop(0, '#fff0b4'); ball.addColorStop(0.3, '#ffcb4d'); ball.addColorStop(0.68, '#f5a51b'); ball.addColorStop(1, '#cf7708');
  c.fillStyle = ball; c.beginPath(); c.arc(809, 486, 80, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(214,126,12,.55)'; c.lineWidth = 2; c.beginPath(); c.arc(809, 486, 79, 0, Math.PI * 2); c.stroke();
}

export async function drawSkillCard(canvas, { name, role, skills }) {
  const en = i18n.language === 'en';
  await Promise.all([document.fonts.load(font(80), 'Aşğıİ'), document.fonts.load(font(40, 400), 'Aşğıİ')]);
  const { width, height } = CARD;
  canvas.width = width; canvas.height = height;
  const c = canvas.getContext('2d');
  const right = width - M;
  const inner = width - 2 * M;
  c.fillStyle = NAVY; c.fillRect(0, 0, width, SPLIT);
  c.fillStyle = PAPER; c.fillRect(0, SPLIT, width, height - SPLIT);
  c.textBaseline = 'alphabetic';

  logo(c, M - 2, 47, 78);
  c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = font(50); c.fillText('Pathora', 145, 106);
  c.fillStyle = '#a9e0d4'; c.font = font(29); if ('letterSpacing' in c) c.letterSpacing = '3px';
  c.textAlign = 'right'; c.fillText(en ? 'SKILL CARD' : 'BECERİ KARTI', right + 3, 99); c.textAlign = 'left'; if ('letterSpacing' in c) c.letterSpacing = '0px';
  c.fillStyle = 'rgba(255,255,255,.26)'; c.fillRect(M, 152, inner, 2);

  // Ad gizlenirse hedef, hedef de yoksa kartın konusu başlık olur.
  c.fillStyle = '#fff'; fitted(c, name || role || (en ? 'My verified skills' : 'Doğrulanan becerilerim'), M, name.length > 34 ? 270 : 278, inner, 98, 52);
  const second = name && role ? `${en ? 'Goal' : 'Hedef'}: ${role}` : role ? (en ? 'The job I am working towards' : 'Hedeflediğim iş') : '';
  if (second) { c.fillStyle = '#cfdbe8'; fitted(c, second, M, 349, inner, 46, 32); }

  landscape(c);

  const names = skills.map((skill) => i18n.t(skill.name));
  c.fillStyle = TEAL; c.font = font(35); c.fillText(en ? 'Verified by test' : names.length === 1 ? 'Testle doğrulanan beceri' : 'Testle doğrulanan beceriler', M, 914);
  if (names.length <= 3) {
    // Az beceride adlar büyük yazılır, tek mühür hepsini kapsar.
    const [size, first, step] = { 1: [150, 1133, 0], 2: [88, 1052, 116], 3: [68, 1010, 92] }[names.length];
    names.forEach((item, index) => { c.fillStyle = NAVY; fitted(c, item, M, first + index * step, 664, size, names.length === 1 ? 72 : 38); });
    seal(c, 887, 1066, 108);
  } else {
    const shown = names.slice(0, 8);
    const rows = Math.ceil(shown.length / 2);
    const step = rows === 2 ? 110 : rows === 3 ? 84 : 68;
    const first = rows === 2 ? 1012 : rows === 3 ? 986 : 974;
    shown.forEach((item, index) => {
      const x = M + (index % 2) * (inner / 2 + 12);
      const y = first + Math.floor(index / 2) * step;
      const r = rows === 2 ? 30 : 24;
      seal(c, x + r, y, r);
      c.fillStyle = NAVY; fitted(c, item, x + r * 2 + 18, y + (rows === 2 ? 15 : 13), inner / 2 - r * 2 - 30, rows === 2 ? 44 : 38, 28);
    });
    if (names.length > shown.length) { c.textAlign = 'right'; c.fillStyle = '#475269'; c.font = font(31); c.fillText(en ? `and ${names.length - shown.length} more` : `ve ${names.length - shown.length} beceri daha`, right, 914); c.textAlign = 'left'; }
  }

  c.fillStyle = '#bccac5'; c.fillRect(M, 1238, inner, 2);
  c.fillStyle = '#475269'; c.font = font(33, 400); c.fillText('pathora.com.tr', M, 1312);
  return new Promise((resolve, reject) => { canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(en ? 'The image could not be created.' : 'Görsel oluşturulamadı.'))), 'image/png'); });
}
