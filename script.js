/* Portfolio — 3D scene + interactions */
const BIRTH = new Date("2002-10-15T18:05:00+05:30"); // ← EDIT: your real birth date & time (drives the Life Counter)

(() => {
  const $ = (s, c = document) => c.querySelector(s), $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let sp = 0; // scroll progress 0 → 1

  /* year + mobile menu */
  $('#year').textContent = new Date().getFullYear();
  const nav = $('#nav'), tog = $('.menu-toggle');
  tog.onclick = () => tog.setAttribute('aria-expanded', nav.classList.toggle('open'));
  nav.onclick = e => { if (e.target.closest('a')) { nav.classList.remove('open'); tog.setAttribute('aria-expanded', false); } };

  /* life counter */
  const age = $('#ageDisplay'), P = n => String(n).padStart(2, '0');
  const tick = () => {
    let s = Math.floor((Date.now() - BIRTH) / 1e3); const y = Math.floor(s / 31556952); s -= y * 31556952;
    age.textContent = `${y}y ${Math.floor(s / 86400)}d ${P(Math.floor(s % 86400 / 3600))}h ${P(Math.floor(s % 3600 / 60))}m ${P(s % 60)}s`;
  };
  tick(); setInterval(tick, 1e3);

  /* scroll progress + active nav link — measured against the canvas' fixed (large-viewport) height,
     so the phone address bar showing/hiding can't make it jump */
  const bar = $('.progress'), links = $$('#nav a'), secs = links.map(a => $(a.getAttribute('href')));
  const bg = $('#bg3d'), vh = () => bg.clientHeight || innerHeight;
  const onScroll = () => {
    const m = document.documentElement.scrollHeight - vh(); sp = m > 0 ? Math.min(1, Math.max(0, scrollY / m)) : 0; // clamped: iOS rubber-band gives negative scrollY
    bar.style.transform = `scaleX(${sp})`;
    secs.forEach((s, i) => { const r = s.getBoundingClientRect(); links[i].classList.toggle('on', r.top < vh() * .4 && r.bottom > vh() * .4); });
  };
  let tk = 0; // at most one update per frame
  const queue = () => { if (!tk) { tk = 1; requestAnimationFrame(() => { tk = 0; onScroll(); }); } };
  ['scroll', 'resize', 'load'].forEach(ev => addEventListener(ev, queue, { passive: true })); onScroll();

  /* reveal on scroll */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('.section-heading,.hero-copy>*,.profile-wrap,.about-grid>*,.research-card,.album-item,.toolkit,.enquiry-copy,.enquiry-form').forEach((el, i) => {
    el.classList.add('rv'); el.style.setProperty('--d', (i % 3) * .12 + 's'); io.observe(el);
  });

  /* 3D tilt cards */
  if (!matchMedia('(hover:none)').matches && !calm)
    $$('.profile-card,.research-card,.album-item,.about-side,.age-counter').forEach(el => {
      el.setAttribute('data-tilt', '');
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        Object.entries({ '--ry': (x - .5) * 9 + 'deg', '--rx': (.5 - y) * 9 + 'deg', '--gx': x * 100 + '%', '--gy': y * 100 + '%' })
          .forEach(([k, v]) => el.style.setProperty(k, v));
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });

  /* background music (optional: set data-src on #bgm in index.html) */
  const bgm = $('#bgm'), mp = $('#musicPrompt');
  if (bgm.dataset.src) { bgm.src = bgm.dataset.src; mp.style.display = 'block'; mp.onclick = () => { bgm.play(); mp.remove(); }; }

  /* enquiry form (Formspree, no page reload) */
  const f = $('#enquiryForm'), st = $('#formStatus');
  f.onsubmit = async e => {
    e.preventDefault(); st.textContent = 'Sending…';
    try {
      const r = await fetch(f.action, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
      if (!r.ok) throw 0;
      f.reset(); st.textContent = 'Thank you! Your message has been sent ✨';
    } catch { st.textContent = 'Something went wrong. Please email me directly.'; }
  };

  /* ---------- 3D scene: DNA helix + particles + floating wireframes ---------- */
  if (!window.THREE) return;
  try {
    const T = THREE, cv = $('#bg3d'), touch = matchMedia('(pointer:coarse)').matches || innerWidth < 860;
    const rd = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: !touch });
    let pr = Math.min(devicePixelRatio, touch ? 1.5 : 2); rd.setPixelRatio(pr);
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(55, 1, .1, 100); cam.position.z = 11;
    sc.add(new T.AmbientLight(0x8890ff, .7));
    const L1 = new T.PointLight(0x9db4ff, 2.4, 45), L2 = new T.PointLight(0xff6b7d, 2, 45);
    L1.position.set(4, 3, 6); L2.position.set(-6, -4, 6); sc.add(L1, L2);

    // double helix, instanced (3 draw calls instead of ~160): gold + blue backbone beads, coral base-pair rungs
    const hx = new T.Group(), N = 64, R = 1.5, seg = touch ? 12 : 20;
    const ball = new T.SphereGeometry(.19, seg, seg), rod = new T.CylinderGeometry(.035, .035, 1, 8);
    const mk = (c, o = 1) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .35, roughness: .25, metalness: .4, transparent: o < 1, opacity: o });
    const iA = new T.InstancedMesh(ball, mk(0xffd24a), N), iB = new T.InstancedMesh(ball, mk(0x6a8dff), N), iR = new T.InstancedMesh(rod, mk(0xff6b7d, .75), N / 2);
    const d = new T.Object3D();
    for (let i = 0, k = 0; i < N; i++) {
      const a = i * .46, y = (i - N / 2) * .36, x = Math.cos(a) * R, z = Math.sin(a) * R;
      d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
      d.position.set(x, y, z); d.updateMatrix(); iA.setMatrixAt(i, d.matrix);
      d.position.set(-x, y, -z); d.updateMatrix(); iB.setMatrixAt(i, d.matrix);
      if (i % 2 === 0) { d.position.set(0, y, 0); d.rotation.set(0, -a, Math.PI / 2); d.scale.set(1, R * 2, 1); d.updateMatrix(); iR.setMatrixAt(k++, d.matrix); }
    }
    [iA, iB, iR].forEach(o => { o.frustumCulled = false; hx.add(o); });
    sc.add(hx);

    // particle field
    const pg = new T.BufferGeometry(), pa = new Float32Array((touch ? 350 : 700) * 3).map((_, i) => (Math.random() - .5) * (i % 3 === 1 ? 60 : 36));
    pg.setAttribute('position', new T.BufferAttribute(pa, 3));
    const pts = new T.Points(pg, new T.PointsMaterial({ size: .05, color: 0xb7c6ff, transparent: true, opacity: .7, depthWrite: false }));
    sc.add(pts);

    // floating wireframe "molecules" that drift into view at different scroll depths
    const cols = [0x6a8dff, 0xffd24a, 0xff6b7d];
    const fl = [[new T.TorusKnotGeometry(.9, .28, 90, 10), -6, -3], [new T.IcosahedronGeometry(1.2, 1), 6.5, -14], [new T.TorusGeometry(1.3, .07, 12, 60), -5.5, -25]].map(([g, x, y], i) => {
      const o = new T.Mesh(g, new T.MeshBasicMaterial({ color: cols[i], wireframe: true, transparent: true, opacity: .4 }));
      o.position.set(x, y, -2 - i); o.userData = { y, r: .25 + i * .12 }; sc.add(o); return o;
    });

    // pointer parallax (mouse only) + size taken from the canvas' own CSS box,
    // so phone toolbars / pinch-zoom never resize or stretch the scene
    let mx = 0, my = 0, W = 0, H = 0;
    if (!touch) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; L1.position.set(mx * 18, -my * 12, 5); });
    const fit = () => {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || (w === W && h === H)) return;
      W = w; H = h; rd.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cv.style.opacity = w < 860 ? .5 : 1;
    };

    const ck = new T.Clock(); let cs = 0, last = 0, n = 0, acc = 0, tier = 0;
    const loop = now => {
      requestAnimationFrame(loop);
      if (now - last < (touch ? 30 : 0)) return; // phones: steady ~30 fps = half the GPU / battery load
      const dt = Math.min(now - last, 100); last = now;
      if (++n > 20) { // after warm-up, measure 60 frames; if the device can't keep up, lower quality step by step
        acc += dt;
        if (n === 80) {
          if (acc / 60 > (touch ? 42 : 28) && tier < 3) { tier++; pr = Math.max(.6, pr * .8); rd.setPixelRatio(pr); if (tier > 1) document.documentElement.classList.add('lite'); }
          n = 20; acc = 0;
        }
      }
      fit();
      const t = calm ? 0 : ck.getElapsedTime(), M = W < 860; cs += (sp - cs) * (1 - Math.pow(.94, dt / 16.7));
      hx.position.set(M ? 0 : Math.cos(cs * Math.PI * 3) * 4, (cs - .5) * 10, 0);
      hx.rotation.set(0, t * .35 + cs * 8, Math.sin(cs * 6) * .25); hx.scale.setScalar(M ? .65 : 1);
      pts.position.y = cs * 6; pts.rotation.y = t * .02;
      fl.forEach(o => { o.rotation.set(t * o.userData.r, t * .3, 0); o.position.y = o.userData.y + cs * 30; });
      cam.position.x += (mx * 2 - cam.position.x) * .04; cam.position.y += (-my * 1.4 - cam.position.y) * .04; cam.lookAt(0, 0, 0);
      rd.render(sc, cam);
    };
    requestAnimationFrame(loop);
  } catch (e) { console.warn('3D scene disabled:', e); }
})();

const music = document.getElementById("backgroundMusic");
const musicPrompt = document.getElementById("musicPrompt");

let musicStarted = false;

async function startBackgroundMusic() {
    if (musicStarted) return;

    try {
        await music.play();

        musicStarted = true;
        musicPrompt.style.display = "none";

        window.removeEventListener("scroll", handleScroll);

    } catch (error) {
        musicPrompt.style.display = "block";
        console.log("Music playback blocked:", error);
    }
}

function handleScroll() {
    if (window.scrollY > 10) {
        startBackgroundMusic();
    }
}

window.addEventListener("scroll", handleScroll, {
    passive: true
});

musicPrompt.addEventListener("click", startBackgroundMusic);


// STOP MUSIC WHEN VISITOR LEAVES THE WEBSITE

document.addEventListener("visibilitychange", function () {

    if (document.hidden) {
        music.pause();
    }

});

// Also stop music when the page is being closed or navigated away

window.addEventListener("pagehide", function () {
    music.pause();
});
