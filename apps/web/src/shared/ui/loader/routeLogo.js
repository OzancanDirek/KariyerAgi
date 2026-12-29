// Hareketli Pathora logosu. index.html içindeki ilk açılış ekranı ve PathoraLoader.jsx aynı çizimi ve zamanlamayı kullanır.
// vite.config.js bu iki işlevi index.html'e metin olarak yazar; bu yüzden dışarıdan hiçbir şey kullanmazlar.

export function routeLogoMarkup() {
  const route = 'M126 263.5V122.8H174.2A39 39 0 0 1 174.2 200.8H156';
  return '<rect data-part="orbit" x="4" y="33" width="326" height="326" rx="77" fill="none" stroke="currentColor" opacity=".035" transform="rotate(15 167 196)"/>'
    + '<rect x="48.8" y="77.7" width="236.3" height="236.3" rx="53" fill="none" stroke="currentColor" stroke-opacity=".23" stroke-width="3"/>'
    + `<g fill="none" stroke="currentColor" stroke-width="21" stroke-linejoin="round"><path d="${route}" opacity=".13"/><path data-part="line" d="${route}"/></g>`
    + '<circle data-part="pulse" cx="156" cy="201" r="16" stroke="#e8a23b" stroke-width="2" fill="none" opacity="0"/>'
    + '<circle data-part="dot" cx="156" cy="201" r="15.8" fill="#e8a23b"/>'
    + '<circle cx="126" cy="263.5" r="15.4" fill="var(--loader-teal)"/><circle cx="126" cy="263.5" r="5.9" fill="var(--loader-bg)"/>';
}

/** Çizimi başlatır, durduran işlevi döner. Hareketi azaltmayı seçen kullanıcıda logo sabit durur. */
export function startRouteLogo(svg) {
  const part = (name) => svg.querySelector(`[data-part=${name}]`);
  const line = part('line'), dot = part('dot'), pulse = part('pulse'), orbit = part('orbit');
  const length = line.getTotalLength();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x) => Math.min(1, Math.max(0, x));
  const ease = (x) => x * x * (3 - 2 * x);
  const started = performance.now();
  let request = 0;
  line.setAttribute('stroke-dasharray', `${length} ${length}`);
  function draw(t) {
    const progress = ease(clamp((t - 0.04) / 0.56)), fade = ease(clamp((t - 0.82) / 0.18)), wave = clamp((t - 0.58) / 0.26);
    const point = line.getPointAtLength(progress * length);
    line.setAttribute('stroke-dashoffset', length * (1 - progress));
    line.style.opacity = 1 - fade;
    dot.setAttribute('cx', point.x);
    dot.setAttribute('cy', point.y);
    dot.setAttribute('r', 15.8 * (1 - fade) * clamp(t / 0.15));
    pulse.setAttribute('r', 16 + wave * 32);
    pulse.style.opacity = wave === 0 ? 0 : 0.65 * (1 - wave);
    orbit.setAttribute('transform', `rotate(${10 * Math.cos(t * Math.PI * 2)} 167 196)`);
  }
  function frame(now) {
    draw((Math.max(0, now - started) % 2350) / 2350);
    request = requestAnimationFrame(frame);
  }
  function play() {
    cancelAnimationFrame(request);
    if (motion.matches) draw(0.81); else request = requestAnimationFrame(frame);
  }
  play();
  motion.addEventListener('change', play);
  return () => { cancelAnimationFrame(request); motion.removeEventListener('change', play); };
}
