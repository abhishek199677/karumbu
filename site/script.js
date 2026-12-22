/* ================================================================
   Karumbu Co. — scroll-scrubbed film engine
   - Preloader with buffering progress bar (never traps scroll)
   - Buttery forward + backward scroll scrubbing of site/film.mp4
   - Live golden-hour mist/droplet canvas reacting to scroll speed
   - Subtle text parallax + optional one-tap cinematic auto-play
   - 8 timed moments: Hero (Roots), 6 Stages, Pack Shot (CTA only)
   ================================================================ */

(() => {
  const loader = document.getElementById("loader");
  const loaderFill = document.getElementById("loaderFill");
  const loaderMeta = document.getElementById("loaderMeta");
  const track = document.getElementById("track");
  const stage = document.getElementById("stage");
  const video = document.getElementById("film");
  const scenes = Array.from(document.querySelectorAll(".scene"));
  const scrim = document.getElementById("scrim");
  const stageEls = Array.from(document.querySelectorAll(".stage-copy"));
  const progressBar = document.getElementById("progressBar");
  const dots = Array.from(document.querySelectorAll(".progress-rail__dots button"));
  const gotoLinks = Array.from(document.querySelectorAll("[data-goto]"));
  const scrollHint = document.getElementById("scrollHint");
  const notice = document.getElementById("notice");
  const canvas = document.getElementById("atmosphere");

  // The recording opens on the field shot, after the film's roots intro.
  const FILM_START = 0.14;

  // Exact film windows [start, end] for the seven on-page chapters.
  const STAGES = [
    [FILM_START, 0.250], // 0: The field
    [0.250, 0.375], // 1: The harvest
    [0.375, 0.500], // 2: Field to press
    [0.500, 0.625], // 3: The press
    [0.625, 0.750], // 4: The pour
    [0.750, 0.875], // 5: The twist
    [0.875, 1.001], // 6: Pack shot (ORDER NOW only)
  ];

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let mode = "scenes";          // promotes to "video" once film.mp4 decodes
  let loaderDone = false;
  let fakeProgress = 0;
  let trackTop = 0;
  let trackSpan = 1;
  let target = 0;
  let current = 0;
  let prevCurrent = 0;
  let scrollVel = 0;            // smoothed scroll velocity for atmosphere particles
  let activeStage = -1;
  let rafId = 0;
  let hintGone = false;
  let pendingSeek = false;
  let scrubTimer = 0;
  let autoPlaying = false;
  let autoStartY = 0;
  let autoStartTime = 0;
  let autoRafId = 0;

  /* ---------- loader ---------- */

  document.body.classList.add("is-loading");

  function setLoaderProgress(pct) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    loaderFill.style.width = `${clamped}%`;
    loaderMeta.textContent = clamped >= 100 ? "Ready" : `Loading film… ${clamped}%`;
  }

  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    clearInterval(crawlTimer);
    setLoaderProgress(100);
    setTimeout(() => {
      loader.classList.add("is-done");
      document.body.classList.remove("is-loading");
      measure();
      readScroll();
    }, 180);
  }

  function updateBuffered() {
    if (loaderDone) return;
    if (video.buffered && video.buffered.length > 0 && isFinite(video.duration) && video.duration > 0) {
      const end = video.buffered.end(video.buffered.length - 1);
      const pct = (end / video.duration) * 100;
      setLoaderProgress(Math.max(fakeProgress, pct));
      if (video.readyState >= 2 && pct >= 35) finishLoader();
    } else if (video.readyState >= 2) {
      finishLoader();
    }
  }

  const crawlTimer = setInterval(() => {
    if (loaderDone) {
      clearInterval(crawlTimer);
      return;
    }
    fakeProgress = Math.min(fakeProgress + 12, 85);
    setLoaderProgress(fakeProgress);
  }, 140);

  /* ---------- layout measuring ---------- */

  function measure() {
    const rect = track.getBoundingClientRect();
    trackTop = rect.top + window.scrollY;
    trackSpan = Math.max(1, track.offsetHeight - window.innerHeight);
  }

  function readScroll() {
    const p = (window.scrollY - trackTop) / trackSpan;
    target = Math.min(1, Math.max(0, p));
    if (!hintGone && target > 0.012) {
      hintGone = true;
      scrollHint.classList.add("is-gone");
    }
  }

  /* ---------- stage selection & text parallax ---------- */

  function stageAt(p) {
    const filmProgress = filmAt(p);
    for (let i = 0; i < STAGES.length; i++) {
      if (filmProgress >= STAGES[i][0] && filmProgress < STAGES[i][1]) return i;
    }
    return STAGES.length - 1;
  }

  function showStage(i) {
    if (i === activeStage) return;
    activeStage = i;
    stageEls.forEach((el, idx) => el.classList.toggle("is-active", idx === i));
    dots.forEach((el, idx) => el.classList.toggle("is-current", idx === i));
    scrim.classList.toggle("is-clear", i === STAGES.length - 1);
  }

  function updateParallax(p) {
    if (reduced) return;
    const i = stageAt(p);
    if (i === STAGES.length - 1) return; // keep final CTA perfectly centered/still
    const [start, end] = STAGES[i];
    const local = (filmAt(p) - start) / Math.max(0.001, end - start); // 0..1 within current chapter
    const shift = (0.5 - local) * 28; // +14px entering -> -14px leaving
    stageEls[i].style.setProperty("--parallax", `${shift.toFixed(1)}px`);
  }

  /* ---------- video scrubbing ---------- */

  function filmAt(p) {
    return FILM_START + p * (1 - FILM_START);
  }

  function paint(p) {
    if (mode === "video" && video.readyState >= 1 && isFinite(video.duration)) {
      const t = filmAt(p) * Math.max(0, video.duration - 0.03);
      if (Math.abs(video.currentTime - t) > 0.015) {
        if (!video.seeking) {
          video.currentTime = t;
          pendingSeek = false;
        } else {
          pendingSeek = true;
        }
      }
    } else {
      const i = Math.min(scenes.length - 1, Math.floor(filmAt(p) * scenes.length));
      scenes.forEach((el, idx) => el.classList.toggle("is-active", idx === i));
    }
  }

  video.addEventListener("seeked", () => {
    if (pendingSeek) {
      pendingSeek = false;
      paint(current);
    }
  });

  function markScrubbing() {
    stage.classList.add("is-scrubbing");
    clearTimeout(scrubTimer);
    scrubTimer = setTimeout(() => {
      stage.classList.remove("is-scrubbing");
    }, 320);
  }

  function tick() {
    const ease = reduced ? 1 : 0.14;
    prevCurrent = current;
    current += (target - current) * ease;
    if (Math.abs(target - current) < 0.00025) current = target;

    const delta = current - prevCurrent;
    scrollVel = scrollVel * 0.72 + delta * 1800;

    paint(current);
    showStage(stageAt(current));
    updateParallax(current);
    progressBar.style.setProperty("--progress", current.toFixed(4));

    rafId = current === target ? 0 : requestAnimationFrame(tick);
  }

  function wake() {
    readScroll();
    markScrubbing();
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  /* ---------- optional one-tap cinematic auto-play ---------- */

  function stopAutoPlay() {
    if (!autoPlaying) return;
    autoPlaying = false;
    if (autoRafId) cancelAnimationFrame(autoRafId);
    autoRafId = 0;
  }

  function startAutoPlay() {
    if (reduced || autoPlaying) return;
    measure();
    const endY = trackTop + trackSpan;
    const remaining = Math.max(0, endY - window.scrollY);
    if (remaining < 10) return;

    autoPlaying = true;
    hintGone = true;
    scrollHint.classList.add("is-gone");
    autoStartY = window.scrollY;
    autoStartTime = performance.now();
    // ~24 seconds for the full film from top to bottom
    const totalMs = (remaining / trackSpan) * 24000;

    function step(now) {
      if (!autoPlaying) return;
      const t = Math.min(1, (now - autoStartTime) / totalMs);
      // gentle ease in/out so start and hero pack-shot arrival feel cinematic
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      window.scrollTo(0, autoStartY + remaining * eased);
      wake();
      if (t < 1) {
        autoRafId = requestAnimationFrame(step);
      } else {
        stopAutoPlay();
      }
    }

    autoRafId = requestAnimationFrame(step);
  }

  scrollHint.addEventListener("click", startAutoPlay);

  /* ---------- golden-hour mist / droplet atmosphere canvas ---------- */

  function initAtmosphere() {
    if (!canvas || reduced) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const COUNT = 36;
    let cw = 0;
    let ch = 0;
    let dpr = 1;
    let motes = [];

    function resizeCanvas() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = window.innerWidth;
      ch = window.innerHeight;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function spawn(randomY) {
      const golden = Math.random() > 0.32;
      return {
        x: Math.random() * cw,
        y: randomY ? Math.random() * ch : ch + 10,
        r: 1.0 + Math.random() * 2.8,
        vy: -0.18 - Math.random() * 0.42,
        vx: (Math.random() - 0.5) * 0.16,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.16 + Math.random() * 0.42,
        color: golden ? "244, 214, 118" : "215, 227, 74",
      };
    }

    resizeCanvas();
    motes = Array.from({ length: COUNT }, () => spawn(true));
    addEventListener("resize", resizeCanvas);

    let last = performance.now();
    function render(now) {
      const dt = Math.min(48, now - last) / 16.67;
      last = now;
      ctx.clearRect(0, 0, cw, ch);

      // Decay scroll velocity smoothly back to gentle ambient drift
      scrollVel *= 0.92;
      const push = Math.max(-10, Math.min(10, scrollVel));

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.phase += 0.018 * dt;
        m.x += (m.vx + Math.sin(m.phase) * 0.18) * dt;
        m.y += (m.vy - push * (0.35 + m.r * 0.22)) * dt;

        if (m.y < -14) {
          m.y = ch + 12;
          m.x = Math.random() * cw;
        } else if (m.y > ch + 14) {
          m.y = -12;
          m.x = Math.random() * cw;
        }
        if (m.x < -12) m.x = cw + 12;
        if (m.x > cw + 12) m.x = -12;

        const twinkle = 0.72 + Math.sin(m.phase * 1.6) * 0.28;
        const a = m.alpha * twinkle;
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r * 2.4);
        g.addColorStop(0, `rgba(${m.color}, ${a.toFixed(3)})`);
        g.addColorStop(1, `rgba(${m.color}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      requestAnimationFrame(render);
    }

    requestAnimationFrame(render);
  }

  /* ---------- video readiness ---------- */

  function primeVideo() {
    const p = video.play();
    if (p && typeof p.then === "function") {
      p.then(() => {
        video.pause();
        paint(current);
      }).catch(() => {});
    }
  }

  function promote() {
    if (mode === "video") return;
    mode = "video";
    stage.classList.add("is-film");
    scenes.forEach((el) => el.classList.remove("is-active"));
    notice.hidden = true;
    primeVideo();
    paint(current);
    finishLoader();
  }

  function fallback(msg) {
    if (mode === "scenes") {
      notice.textContent = msg;
      notice.hidden = false;
      paint(current);
    }
    finishLoader();
  }

  video.addEventListener("progress", updateBuffered);
  video.addEventListener("loadedmetadata", () => {
    updateBuffered();
    paint(current);
  });
  video.addEventListener("loadeddata", () => {
    if (video.readyState >= 2 && video.videoWidth > 0) promote();
  });
  video.addEventListener("canplay", () => {
    if (video.readyState >= 2 && video.videoWidth > 0) promote();
  });
  video.addEventListener("error", () =>
    fallback("film.mp4 is missing or couldn't load — run build-film-from-frames.sh or merge-film.sh.")
  );

  if (video.readyState >= 2 && video.videoWidth > 0) {
    promote();
  }

  setTimeout(() => {
    if (!loaderDone) {
      if (video.readyState >= 2 && video.videoWidth > 0) promote();
      else fallback("film.mp4 is missing or slow to load — check that site/film.mp4 exists.");
    }
  }, 3500);

  /* ---------- chapter navigation ---------- */

  function goToStage(i) {
    stopAutoPlay();
    const [start, end] = STAGES[i] || STAGES[0];
    const filmMid = i === 0 ? FILM_START : i === STAGES.length - 1 ? 1 : (start + end) * 0.5;
    const scrollMid = (filmMid - FILM_START) / (1 - FILM_START);
    window.scrollTo({ top: trackTop + scrollMid * trackSpan, behavior: reduced ? "auto" : "smooth" });
  }

  gotoLinks.forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      goToStage(Number(el.dataset.goto));
    });
  });

  /* ---------- events ---------- */

  addEventListener("wheel", () => { stopAutoPlay(); wake(); }, { passive: true });
  addEventListener("touchstart", stopAutoPlay, { passive: true });
  addEventListener("touchmove", wake, { passive: true });
  addEventListener("keydown", (e) => {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Space", " "].includes(e.key)) {
      stopAutoPlay();
    }
  });
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", () => { measure(); readScroll(); wake(); });
  addEventListener("load", () => { measure(); readScroll(); wake(); });

  initAtmosphere();
  measure();
  readScroll();
  current = target;
  showStage(stageAt(current));
  updateParallax(current);
  wake();
})();
