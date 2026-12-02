const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = { x: 0, y: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });

// Menu mobile
const menu = document.getElementById('menu'), menuBtn = document.getElementById('menu-btn');
menuBtn.addEventListener('click', () => menuBtn.setAttribute('aria-expanded', menu.classList.toggle('open')));
menu.addEventListener('click', e => { if (e.target.tagName === 'A') { menu.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); } });

// Efek mengetik di hero
const words = ['website fullstack.', 'solusi berbasis cloud.', 'ide menjadi produk.'];
const typed = document.getElementById('typed');
if (reduce) typed.textContent = words[0];
else {
  let w = 0, c = 0, del = false;
  (function tick() {
    const word = words[w];
    typed.textContent = word.slice(0, c);
    if (!del && c === word.length) { del = true; return setTimeout(tick, 1600); }
    if (del && c === 0) { del = false; w = (w + 1) % words.length; }
    c += del ? -1 : 1;
    setTimeout(tick, del ? 35 : 75);
  })();
}

// ===== Slideshow: tiap slide punya efek masuk sendiri, arah berbalik saat mundur =====
const slides = [...document.querySelectorAll('main > section')];
const dots = document.getElementById('dots'), slideNo = document.getElementById('slide-no');
document.getElementById('slide-total').textContent = String(slides.length).padStart(2, '0');
slides.forEach((s, i) => {
  const a = document.createElement('a');
  a.href = '#' + s.id; a.setAttribute('aria-label', 'Slide ' + (i + 1) + ': ' + s.id);
  dots.appendChild(a);
});

// Efek transisi: [keyframe masuk, keyframe keluar] untuk arah maju; mundur = dibalik
const P = 'perspective(1400px) ';
const FX = {
  slideRight: d => [[{ transform: `translateX(${100 * d}%)` }, { transform: 'none' }], [{ transform: 'none' }, { transform: `translateX(${-100 * d}%)` }]],
  slideUp:    d => [[{ transform: `translateY(${100 * d}%)` }, { transform: 'none' }], [{ transform: 'none' }, { transform: `translateY(${-100 * d}%)` }]],
  cube:       d => [[{ transform: P + `translateX(${50 * d}%) rotateY(${-90 * d}deg) translateX(${50 * d}%)`, transformOrigin: 'center' }, { transform: P + 'none' }],
                    [{ transform: P + 'none' }, { transform: P + `translateX(${-50 * d}%) rotateY(${90 * d}deg) translateX(${-50 * d}%)` }]],
  flip:       d => [[{ transform: P + `rotateX(${-80 * d}deg)`, opacity: 0, transformOrigin: d > 0 ? 'bottom' : 'top' }, { transform: P + 'none', opacity: 1, transformOrigin: d > 0 ? 'bottom' : 'top' }],
                    [{ transform: P + 'none', opacity: 1, transformOrigin: d > 0 ? 'top' : 'bottom' }, { transform: P + `rotateX(${80 * d}deg)`, opacity: 0, transformOrigin: d > 0 ? 'top' : 'bottom' }]],
  zoom:       d => [[{ transform: `scale(${d > 0 ? .5 : 1.5})`, opacity: 0, filter: 'blur(12px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }],
                    [{ transform: 'none', opacity: 1, filter: 'blur(0)' }, { transform: `scale(${d > 0 ? 1.5 : .5})`, opacity: 0, filter: 'blur(12px)' }]],
  wipe:       d => [[{ clipPath: d > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], [{ opacity: 1, transform: 'none' }, { opacity: .3, transform: `translateX(${-15 * d}%)` }]],
  diagonal:   d => [[{ transform: `translate(${-100 * d}%, ${100 * d}%) rotate(${-12 * d}deg)` }, { transform: 'none' }], [{ transform: 'none' }, { transform: `translate(${100 * d}%, ${-100 * d}%) rotate(${12 * d}deg)` }]],
  portal:     (d, x = 50, y = 50) => [[{ clipPath: `circle(0% at ${x}% ${y}%)` }, { clipPath: `circle(150% at ${x}% ${y}%)` }], [{ transform: 'none', opacity: 1 }, { transform: 'scale(.85)', opacity: 0 }]],
};
// Efek masuk untuk tiap slide (urutan: home, about, journey, projects, skills, certificates, contact)
const slideFx = ['zoom', 'slideRight', 'cube', 'diagonal', 'flip', 'wipe', 'portal'];

let current = -1, busy = false, progress = 0, navToken = 0;
function show(i, opts = {}) {
  i = Math.max(0, Math.min(slides.length - 1, i));
  if (i === current || busy) return;
  const prev = slides[current], next = slides[i];
  const dir = i > current ? 1 : -1;
  current = i;
  progress = i / (slides.length - 1);
  slideNo.textContent = String(i + 1).padStart(2, '0');
  [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
  menu.querySelectorAll('a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + next.id));
  history.replaceState(null, '', '#' + next.id);
  next.scrollTop = 0;
  next.classList.add('active');
  next.querySelectorAll('.reveal').forEach(el => el.classList.remove('in'));
  const revealIn = () => next.querySelectorAll('.reveal').forEach((el, k) => setTimeout(() => el.classList.add('in'), 80 * k));
  if (!prev || reduce) { prev?.classList.remove('active'); revealIn(); return; }
  busy = true;
  const [kIn, kOut] = FX[opts.fx || slideFx[i]](dir, opts.x, opts.y);
  const timing = { duration: 900, easing: 'cubic-bezier(.7,0,.2,1)' };
  prev.classList.add('leaving');
  const a = next.animate(kIn, timing), b = prev.animate(kOut, timing);
  setTimeout(revealIn, 350);
  const token = ++navToken;
  const done = () => { if (token !== navToken) return; prev.classList.remove('active', 'leaving'); busy = false; };
  Promise.all([a.finished, b.finished]).finally(done);
  setTimeout(done, timing.duration + 150); // pengaman bila event animasi tertunda (tab di latar)
}

// Semua link ke #slide (menu, titik, tombol) memakai transisi; klik dari menu = efek portal dari titik klik
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const i = slides.findIndex(s => '#' + s.id === a.getAttribute('href'));
  if (i < 0) return;
  e.preventDefault();
  const fromMenu = a.closest('#menu');
  show(i, fromMenu ? { fx: 'portal', x: e.clientX / innerWidth * 100, y: e.clientY / innerHeight * 100 } : {});
});

// Keyboard: ↓ → PageDown = maju, ↑ ← PageUp = mundur, Home/End
addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const step = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ' ': 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
  if (e.key === 'Home') { e.preventDefault(); return show(0); }
  if (e.key === 'End') { e.preventDefault(); return show(slides.length - 1); }
  if (!step) return;
  const s = slides[current];
  // biarkan slide yang isinya panjang di-scroll dulu dengan panah atas/bawah
  const canScroll = e.key.startsWith('Arrow') && (e.key === 'ArrowDown' ? s.scrollTop + s.clientHeight < s.scrollHeight - 2 : e.key === 'ArrowUp' && s.scrollTop > 2);
  if (canScroll) return;
  e.preventDefault();
  show(current + step);
});

// Roda mouse: pindah slide di ujung konten, dengan jeda supaya tidak melompat beberapa slide
let wheelLock = 0;
addEventListener('wheel', e => {
  const s = slides[current], dy = e.deltaY;
  const atEdge = dy > 0 ? s.scrollTop + s.clientHeight >= s.scrollHeight - 2 : s.scrollTop <= 2;
  if (!atEdge || Math.abs(dy) < 15 || Date.now() < wheelLock) return;
  wheelLock = Date.now() + 1100;
  show(current + (dy > 0 ? 1 : -1));
}, { passive: true });

// Swipe di HP: kiri/kanan dan atas/bawah
let t0 = null;
addEventListener('touchstart', e => { t0 = e.touches[0]; }, { passive: true });
addEventListener('touchend', e => {
  if (!t0) return;
  const t = e.changedTouches[0], dx = t.clientX - t0.clientX, dy = t.clientY - t0.clientY, s = slides[current];
  t0 = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) return show(current + (dx < 0 ? 1 : -1));
  if (Math.abs(dy) > 80) {
    if (dy < 0 && s.scrollTop + s.clientHeight >= s.scrollHeight - 2) show(current + 1);
    if (dy > 0 && s.scrollTop <= 2) show(current - 1);
  }
}, { passive: true });

const fromHash = () => Math.max(0, slides.findIndex(s => '#' + s.id === location.hash));
addEventListener('hashchange', () => show(fromHash()));
show(fromHash());


// Kartu miring 3D mengikuti kursor
if (!reduce && matchMedia('(hover: hover)').matches) {
  document.querySelectorAll('.tilt').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 16 + 'deg');
      el.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -16 + 'deg');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
}

// Bola tag skill 3D (titik fibonacci di permukaan bola)
const sphere = document.getElementById('sphere');
const techs = ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'PHP', 'MySQL', 'Alibaba Cloud', 'OSS', 'Git', 'Figma', 'VS Code', 'REST API', 'Linux', 'npm', 'JSON', 'GitHub', 'SQL'];
const pts = techs.map((t, i) => {
  const y = 1 - (i / (techs.length - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * Math.PI * (3 - Math.sqrt(5));
  const span = document.createElement('span'); span.textContent = t; sphere.appendChild(span);
  return { span, x: Math.cos(th) * r, y, z: Math.sin(th) * r };
});
let ax = 0, ay = 0;
function drawSphere() {
  const R = Math.min(sphere.clientWidth, sphere.clientHeight) * .42;
  const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
  for (const p of pts) {
    const x1 = p.x * cy + p.z * sy, z1 = -p.x * sy + p.z * cy;
    const y2 = p.y * cx - z1 * sx, z2 = p.y * sx + z1 * cx;
    const s = (z2 + 2) / 3;
    p.span.style.transform = `translate(-50%,-50%) translate3d(${x1 * R}px,${y2 * R}px,${z2 * R}px) scale(${s})`;
    p.span.style.opacity = .25 + .75 * (z2 + 1) / 2;
    p.span.style.zIndex = Math.round(z2 * 100) + 100;
  }
}
drawSphere();

// Latar 3D: jaringan node data + inti wireframe + lantai grid
const canvas = document.getElementById('bg3d');
let THREE;
try { THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'); } catch (e) { console.warn('Three.js gagal dimuat, latar 3D dilewati', e); }

let tick3d = () => {};
if (THREE) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x05070d, 0.045);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  // Inti: icosahedron wireframe berlapis
  const core = new THREE.Group();
  core.add(new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.2, 1)), new THREE.LineBasicMaterial({ color: 0x00ffa3, transparent: true, opacity: .55 })));
  core.add(new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.OctahedronGeometry(1.2, 0)), new THREE.LineBasicMaterial({ color: 0x38d5ff, transparent: true, opacity: .8 })));
  core.add(new THREE.Points(new THREE.IcosahedronGeometry(2.2, 1), new THREE.PointsMaterial({ color: 0x00ffa3, size: .09, transparent: true })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, .012, 8, 120), new THREE.MeshBasicMaterial({ color: 0x38d5ff, transparent: true, opacity: .5 }));
  ring.rotation.x = Math.PI / 2.4; core.add(ring);
  scene.add(core);

  // Jaringan node yang saling terhubung
  const N = innerWidth < 700 ? 70 : 140, D = 2.6;
  const nodes = Array.from({ length: N }, () => ({
    p: new THREE.Vector3((Math.random() - .5) * 26, (Math.random() - .5) * 16, (Math.random() - .5) * 30 - 6),
    v: new THREE.Vector3((Math.random() - .5) * .01, (Math.random() - .5) * .01, (Math.random() - .5) * .01),
  }));
  const nodePos = new Float32Array(N * 3);
  const nodeGeo = new THREE.BufferGeometry(); nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
  scene.add(new THREE.Points(nodeGeo, new THREE.PointsMaterial({ color: 0x38d5ff, size: .05 })));
  const maxSeg = N * 8, linePos = new Float32Array(maxSeg * 6);
  const lineGeo = new THREE.BufferGeometry(); lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  scene.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: 0x00ffa3, transparent: true, opacity: .18 })));

  // Lantai grid ala cyber
  const grid = new THREE.GridHelper(80, 60, 0x00ffa3, 0x0b3a3a);
  grid.position.y = -5; grid.material.transparent = true; grid.material.opacity = .35;
  scene.add(grid);

  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  tick3d = (t, scroll) => {
    core.rotation.y = t * .25 + scroll * 4;
    core.rotation.x = t * .12;
    ring.rotation.z = t * .4;
    grid.position.z = camera.position.z - 9 + (t * 1.5) % (80 / 60);
    // kamera "terbang" masuk ke jaringan saat scroll
    camera.position.z += ((9 - scroll * 14) - camera.position.z) * .08;
    // inti ikut kamera, mundur & meredup (fog) setelah hero agar teks tetap terbaca
    core.position.x = innerWidth > 860 ? 3.5 : 0;
    core.position.z = camera.position.z - 9 - Math.min(scroll * 60, 9);
    const fade = Math.max(.2, 1 - scroll * 8);
    core.traverse(o => o.material && (o.material.opacity = (o.userData.o ??= o.material.opacity) * fade));
    camera.position.x += (mouse.x * 1.2 - camera.position.x) * .05;
    camera.position.y += (-mouse.y * .8 - camera.position.y) * .05;
    camera.lookAt(0, 0, camera.position.z - 9);

    let seg = 0;
    for (let i = 0; i < N; i++) {
      const a = nodes[i].p; a.add(nodes[i].v);
      if (Math.abs(a.x) > 13) nodes[i].v.x *= -1;
      if (Math.abs(a.y) > 8) nodes[i].v.y *= -1;
      if (a.z > 9 || a.z < -21) nodes[i].v.z *= -1;
      nodePos.set([a.x, a.y, a.z], i * 3);
      for (let j = i + 1; j < N && seg < maxSeg; j++) {
        const b = nodes[j].p;
        if (a.distanceToSquared(b) < D * D) { linePos.set([a.x, a.y, a.z, b.x, b.y, b.z], seg * 6); seg++; }
      }
    }
    nodeGeo.attributes.position.needsUpdate = true;
    lineGeo.setDrawRange(0, seg * 2); lineGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
  };
}

// Satu loop animasi untuk semuanya
const clock = performance.now(); let smooth = 0;
function loop(now) {
  const t = (now - clock) / 1000;
  smooth += (progress - smooth) * .06; const scroll = smooth;
  ax += mouse.y * .01 + .002; ay += mouse.x * .01 + .004;
  drawSphere();
  tick3d(t, scroll);
  if (!reduce) requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
