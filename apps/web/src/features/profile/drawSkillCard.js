import i18n from '../../i18n.js';

// Paylaşılacak görsel tarayıcıda çizilir; sunucuya gönderilmez ve herkese açık bir sayfa oluşturmaz.
export const CARD = { width: 1080, height: 1350 };
const DISPLAY = '"Bricolage Grotesque", "Instrument Sans", system-ui, sans-serif';
const BODY = '"Instrument Sans", system-ui, sans-serif';
const M = 88;

function token(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

function wrap(context, text, width, maxLines) {
  const lines = [];
  let line = '';
  text.split(/\s+/).forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width > width && line) { lines.push(line); line = word; } else line = next;
  });
  lines.push(line);
  const shown = lines.slice(0, maxLines).map((item) => {
    let value = item;
    while (context.measureText(value).width > width && value.length > 1) value = `${value.replace(/…$/, '').slice(0, -1)}…`;
    return value;
  });
  if (lines.length > maxLines) shown[maxLines - 1] = `${shown[maxLines - 1].replace(/…$/, '')}…`;
  return shown;
}

function check(context, x, y, size, color) {
  context.strokeStyle = color; context.lineWidth = size / 5; context.lineCap = 'round'; context.lineJoin = 'round';
  context.beginPath(); context.moveTo(x - size * 0.42, y); context.lineTo(x - size * 0.1, y + size * 0.32); context.lineTo(x + size * 0.45, y - size * 0.34); context.stroke();
}

function loadLogo() {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image); image.onerror = () => resolve(null);
    image.src = '/brand/pathora-icon-1024.png?v=2';
  });
}

export async function drawSkillCard(canvas, { name, role, skills }) {
  const en = i18n.language === 'en';
  const [logo] = await Promise.all([loadLogo(), document.fonts.load(`600 80px ${DISPLAY}`, 'Aşğıİ'), document.fonts.load(`600 40px ${BODY}`, 'Aşğıİ'), document.fonts.load(`400 40px ${BODY}`, 'Aşğıİ')]);
  const { width, height } = CARD;
  canvas.width = width; canvas.height = height;
  const c = canvas.getContext('2d');
  const ink = token('--color-ink');
  const accent = token('--color-accent');
  c.fillStyle = ink; c.fillRect(0, 0, width, height);
  c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 2;
  for (let x = 54; x < width; x += 54) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, height); c.stroke(); }
  for (let y = 54; y < height; y += 54) { c.beginPath(); c.moveTo(0, y); c.lineTo(width, y); c.stroke(); }

  c.textBaseline = 'alphabetic'; c.textAlign = 'left';
  let y = 150;
  if (name) { c.font = `400 44px ${BODY}`; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText(wrap(c, name, width - 2 * M, 1)[0], M, y); y += 104; } else y += 24;
  c.font = `600 88px ${DISPLAY}`; c.fillStyle = '#fff';
  const title = role ? (en ? `On the way to ${role}` : `${role} yolunda`) : (en ? 'My verified skills' : 'Doğrulanan becerilerim');
  wrap(c, title, width - 2 * M, 2).forEach((line) => { c.fillText(line, M, y); y += 94; });

  // Rota: her durak testle doğrulanmış bir beceridir; bayrak hedeftir.
  const top = 430;
  const point = (t) => ({ x: M + 20 + t * (width - 2 * M - 60), y: top + 190 - t * 130 + Math.sin(t * Math.PI * 2.2) * 46 });
  const stops = Math.min(skills.length, 5);
  const last = stops ? 0.12 + ((stops - 1) / 5) * 0.8 : 0;
  const trace = (from, to) => { c.beginPath(); for (let step = 0; step <= 120; step++) { const p = point(from + (to - from) * step / 120); if (step) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y); } c.stroke(); };
  c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 6; c.setLineDash([1, 20]); trace(last, 1); c.setLineDash([]);
  c.strokeStyle = '#fff'; c.lineWidth = 8; if (last) trace(0, last);
  for (let index = 0; index < stops; index++) {
    const p = point(0.12 + (index / 5) * 0.8);
    c.fillStyle = ink; c.beginPath(); c.arc(p.x, p.y, 34, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, 26, 0, Math.PI * 2); c.fill();
    check(c, p.x, p.y, 24, ink);
  }
  const goal = point(1);
  c.fillStyle = ink; c.beginPath(); c.arc(goal.x, goal.y, 40, 0, Math.PI * 2); c.fill();
  c.strokeStyle = accent; c.lineWidth = 6; c.beginPath(); c.arc(goal.x, goal.y, 32, 0, Math.PI * 2); c.stroke();
  c.fillStyle = accent; c.beginPath(); c.moveTo(goal.x - 10, goal.y - 17); c.lineTo(goal.x + 16, goal.y - 8); c.lineTo(goal.x - 10, goal.y + 2); c.fill(); c.fillRect(goal.x - 13, goal.y - 18, 5, 36);

  y = 750;
  c.font = `600 40px ${BODY}`; c.fillStyle = '#fff'; c.fillText(en ? 'Verified by test' : 'Testle doğrulanan beceriler', M, y);
  y += 34;
  const columns = skills.length > 4 ? 2 : 1;
  const gap = 20;
  const box = (width - 2 * M - gap * (columns - 1)) / columns;
  const shown = skills.slice(0, 8);
  shown.forEach((skill, index) => {
    const x = M + (index % columns) * (box + gap);
    const rowY = y + Math.floor(index / columns) * 96;
    c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.roundRect(x, rowY, box, 80, 12); c.fill();
    check(c, x + 44, rowY + 40, 28, '#fff');
    c.font = `600 38px ${BODY}`; c.fillStyle = '#fff'; c.fillText(wrap(c, i18n.t(skill.name), box - 110, 1)[0], x + 84, rowY + 53);
  });
  if (skills.length > shown.length) { c.font = `400 34px ${BODY}`; c.fillStyle = 'rgba(255,255,255,.85)'; c.fillText(en ? `and ${skills.length - shown.length} more` : `ve ${skills.length - shown.length} beceri daha`, M, y + 4 * 96 + 26); }

  const base = height - 92;
  if (logo) { c.save(); c.beginPath(); c.roundRect(M, base - 50, 68, 68, 14); c.clip(); c.drawImage(logo, M, base - 50, 68, 68); c.restore(); }
  c.font = `600 46px ${DISPLAY}`; c.fillStyle = '#fff'; c.fillText('Pathora', M + (logo ? 88 : 0), base);
  c.font = `400 36px ${BODY}`; c.fillStyle = 'rgba(255,255,255,.85)'; c.textAlign = 'right'; c.fillText('pathora.com.tr', width - M, base);
  return new Promise((resolve, reject) => { canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error(en ? 'The image could not be created.' : 'Görsel oluşturulamadı.'))), 'image/png'); });
}
