/* Portfolio — 3D scene + interactions */
const BIRTH = new Date('2000-01-01T00:00:00'); // ← EDIT: your real birth date & time (drives the Life Counter)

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

  /* scroll progress + active nav link */
  const bar = $('.progress'), links = $$('#nav a'), secs = links.map(a => $(a.getAttribute('href')));
  const onScroll = () => {
    const m = document.documentElement.scrollHeight - innerHeight; sp = m > 0 ? scrollY / m : 0;
    bar.style.transform = `scaleX(${sp})`;
    secs.forEach((s, i) => { const r = s.getBoundingClientRect(); links[i].classList.toggle('on', r.top < innerHeight * .4 && r.bottom > innerHeight * .4); });
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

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
    const T = THREE, cv = $('#bg3d'), rd = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true });
    rd.setPixelRatio(Math.min(devicePixelRatio, 2));
    const sc = new T.Scene(), cam = new T.PerspectiveCamera(55, 1, .1, 100); cam.position.z = 11;
    sc.add(new T.AmbientLight(0x8890ff, .7));
    const L1 = new T.PointLight(0x9db4ff, 2.4, 45), L2 = new T.PointLight(0xff6b7d, 2, 45);
    L1.position.set(4, 3, 6); L2.position.set(-6, -4, 6); sc.add(L1, L2);

    // double helix: gold + blue backbone beads, coral base-pair rungs
    const hx = new T.Group(), N = 64, R = 1.5, ball = new T.SphereGeometry(.19, 20, 20), rod = new T.CylinderGeometry(.035, .035, 1, 8);
    const mk = (c, o = 1) => new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .35, roughness: .25, metalness: .4, transparent: o < 1, opacity: o });
    const mA = mk(0xffd24a), mB = mk(0x6a8dff), mR = mk(0xff6b7d, .75);
    for (let i = 0; i < N; i++) {
      const a = i * .46, y = (i - N / 2) * .36, x = Math.cos(a) * R, z = Math.sin(a) * R;
      const s1 = new T.Mesh(ball, mA), s2 = new T.Mesh(ball, mB);
      s1.position.set(x, y, z); s2.position.set(-x, y, -z); hx.add(s1, s2);
      if (i % 2 === 0) { const r = new T.Mesh(rod, mR); r.position.set(0, y, 0); r.scale.y = R * 2; r.rotation.set(0, -a, Math.PI / 2); hx.add(r); }
    }
    sc.add(hx);

    // particle field
    const pg = new T.BufferGeometry(), pa = new Float32Array(2100).map((_, i) => (Math.random() - .5) * (i % 3 === 1 ? 60 : 36));
    pg.setAttribute('position', new T.BufferAttribute(pa, 3));
    const pts = new T.Points(pg, new T.PointsMaterial({ size: .05, color: 0xb7c6ff, transparent: true, opacity: .7, depthWrite: false }));
    sc.add(pts);

    // floating wireframe "molecules" that drift into view at different scroll depths
    const cols = [0x6a8dff, 0xffd24a, 0xff6b7d];
    const fl = [[new T.TorusKnotGeometry(.9, .28, 90, 10), -6, -3], [new T.IcosahedronGeometry(1.2, 1), 6.5, -14], [new T.TorusGeometry(1.3, .07, 12, 60), -5.5, -25]].map(([g, x, y], i) => {
      const o = new T.Mesh(g, new T.MeshBasicMaterial({ color: cols[i], wireframe: true, transparent: true, opacity: .4 }));
      o.position.set(x, y, -2 - i); o.userData = { y, r: .25 + i * .12 }; sc.add(o); return o;
    });

    // pointer parallax + resize
    let mx = 0, my = 0;
    addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; L1.position.set(mx * 18, -my * 12, 5); });
    const mob = () => innerWidth < 860;
    const rs = () => { rd.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cv.style.opacity = mob() ? .5 : 1; };
    addEventListener('resize', rs); rs();

    const ck = new T.Clock(); let cs = 0; // cs = smoothed scroll progress
    const loop = () => {
      requestAnimationFrame(loop);
      const t = calm ? 0 : ck.getElapsedTime(), M = mob(); cs += (sp - cs) * .06;
      hx.position.set(M ? 0 : Math.cos(cs * Math.PI * 3) * 4, (cs - .5) * 10, 0);
      hx.rotation.set(0, t * .35 + cs * 8, Math.sin(cs * 6) * .25); hx.scale.setScalar(M ? .65 : 1);
      pts.position.y = cs * 6; pts.rotation.y = t * .02;
      fl.forEach(o => { o.rotation.set(t * o.userData.r, t * .3, 0); o.position.y = o.userData.y + cs * 30; });
      cam.position.x += (mx * 2 - cam.position.x) * .04; cam.position.y += (-my * 1.4 - cam.position.y) * .04; cam.lookAt(0, 0, 0);
      rd.render(sc, cam);
    };
    loop();
  } catch (e) { console.warn('3D scene disabled:', e); }
})();
