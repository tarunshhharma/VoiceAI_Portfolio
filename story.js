(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  /* ---------- Toast Helper ---------- */
  const toastEl = $('#toast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
  }

  /* ---------- Web Audio Sound Engine ---------- */
  let audioCtx = null;
  let soundOn = false;
  const audioBtn = $('#audio');
  const heroSoundBtn = $('#heroSound');

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function playTone(freq = 440, dur = 0.12, vol = 0.045, type = 'sine') {
    if (!soundOn) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0008, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function setSound(next) {
    soundOn = next;
    if (audioBtn) {
      audioBtn.setAttribute('aria-pressed', String(soundOn));
      audioBtn.innerHTML = soundOn
        ? '♫ <span class="util-label">On</span>'
        : '♫ <span class="util-label">Off</span>';
    }
    if (heroSoundBtn) {
      heroSoundBtn.setAttribute('aria-pressed', String(soundOn));
      heroSoundBtn.textContent = soundOn ? 'Sound on ♫' : 'Better with sound';
    }
    if (soundOn) {
      ensureAudio();
      playTone(523.25, 0.22, 0.055);
      showToast('Subtle UI sound effects enabled');
    } else {
      showToast('Sound effects muted');
    }
  }

  audioBtn?.addEventListener('click', () => setSound(!soundOn));
  heroSoundBtn?.addEventListener('click', () => setSound(!soundOn));

  /* ---------- Live IST Clock (kshv.me touch) ---------- */
  const clockEl = $('#istClock');
  function updateClock() {
    if (!clockEl) return;
    try {
      const time = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(new Date()).toLowerCase();
      clockEl.textContent = `${time} · Noida, IN`;
    } catch {
      clockEl.textContent = 'IST · Noida, IN';
    }
  }
  updateClock();
  setInterval(updateClock, 15000);

  /* ---------- Charcoal / Paper Theme Toggle ---------- */
  const themeBtn = $('#themeToggle');
  function applyTheme(mode, announce = false) {
    const isPaper = mode === 'paper';
    document.documentElement.dataset.theme = isPaper ? 'paper' : 'dark';
    try { localStorage.setItem('ts_theme', mode); } catch {}
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(isPaper));
      themeBtn.innerHTML = isPaper
        ? '☀ <span class="util-label">Paper</span>'
        : '☾ <span class="util-label">Dark</span>';
    }
    if (announce) {
      playTone(isPaper ? 587.33 : 392, 0.14, 0.04);
      showToast(isPaper ? 'Switched to Paper theme' : 'Switched to Charcoal theme');
    }
  }
  try {
    const saved = localStorage.getItem('ts_theme');
    if (saved === 'paper') applyTheme('paper', false);
  } catch {}
  themeBtn?.addEventListener('click', () => {
    const current = document.documentElement.dataset.theme === 'paper' ? 'paper' : 'dark';
    applyTheme(current === 'paper' ? 'dark' : 'paper', true);
  });

  /* ---------- Wire Footer Resume to Embedded PDF ---------- */
  const resumeLink = $('#resumeLink');
  const footerResume = $('#footerResume');
  if (resumeLink && footerResume) {
    footerResume.href = resumeLink.getAttribute('href') || '#top';
  }

  /* ---------- Click-to-Copy Email ---------- */
  $$('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        const ta = document.createElement('textarea');
        ta.value = value;
        document.body.append(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      playTone(659.25, 0.16, 0.045);
      showToast(`Copied ${value}`);
      const tag = btn.querySelector('.copy-tag, .copy-hint');
      if (tag) {
        const prev = tag.textContent;
        tag.textContent = 'Copied ✓';
        setTimeout(() => { tag.textContent = prev; }, 1600);
      }
    });
  });

  /* ---------- 4-Act Hero Scroll Narrative + Breadcrumb Sync ---------- */
  const trackEl = $('#top');
  const stepsEl = $('.steps');
  const storyLine = $('#storyLine');
  const actPills = $$('#actBreadcrumb .act-pill');
  const actLabels = ['Listen', 'Switch', 'Pause', 'Handoff'];
  const actLines = [
    storyLine ? storyLine.textContent : 'I build voice agents that speak Hindi and English and know when to listen.',
    'A caller switches from Hindi to English mid-sentence. The agent follows along without losing context.',
    'If the caller interrupts mid-turn, Silero VAD stops playback immediately and listens again.',
    'When a request involves hardship or compliance risk, the agent hands the call over cleanly to a person.',
  ];
  const actNotes = [261.63, 329.63, 392.0, 523.25];
  let activeAct = -1;

  const scrollDistance = () =>
    trackEl ? Math.max(0, trackEl.offsetHeight - trackEl.firstElementChild.offsetHeight) : 0;

  function setAct(idx, playChime = true) {
    if (activeAct === idx) return;
    activeAct = idx;
    if (storyLine) storyLine.textContent = actLines[idx];
    if (stepsEl) {
      [...stepsEl.children].forEach((b, j) => b.setAttribute('aria-pressed', String(idx === j)));
    }
    actPills.forEach((pill, j) => {
      const isCur = idx === j;
      pill.classList.toggle('is-current', isCur);
      pill.textContent = isCur ? `0${j + 1} · ${actLabels[j]}` : `0${j + 1}`;
    });
    if (playChime) playTone(actNotes[idx], 0.42, 0.048);
  }

  function jumpToAct(idx) {
    setAct(idx, true);
    const d = scrollDistance();
    if (d > 0) window.scrollTo({ top: (d * idx) / 3, behavior: 'smooth' });
  }

  if (stepsEl) {
    stepsEl.replaceChildren();
    actLabels.forEach((label, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `0${i + 1} ${label}`;
      b.onclick = () => jumpToAct(i);
      stepsEl.append(b);
    });
  }

  actPills.forEach((pill) => {
    pill.addEventListener('click', () => jumpToAct(Number(pill.dataset.act) || 0));
  });

  function syncActScroll() {
    const d = scrollDistance();
    if (d > 0 && window.scrollY <= d + 120) {
      const i = Math.min(3, Math.max(0, Math.round((window.scrollY * 3) / d)));
      setAct(i, true);
    }
  }
  window.addEventListener('scroll', syncActScroll, { passive: true });
  setAct(0, false);

  /* ---------- Morphing Selection Frame (kshv.me signature) ---------- */
  const bioStage = $('#bioStage');
  const selFrame = $('#selFrame');
  const selDim = $('#selDim');
  const kws = $$('.kw', bioStage || document);
  let activeKw = kws[0] || null;

  function placeFrame(target, withSound = false) {
    if (!bioStage || !selFrame || !target) return;
    const stageRect = bioStage.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    const firstTop = kws[0] ? kws[0].getBoundingClientRect().top : rect.top;
    const isLowerLine = rect.top - firstTop > 14;
    const padX = 4;
    const padY = 2;
    selFrame.classList.toggle('badge-below', isLowerLine);
    selFrame.style.transform = `translate(${rect.left - stageRect.left - padX}px, ${rect.top - stageRect.top - padY}px)`;
    selFrame.style.width = `${rect.width + padX * 2}px`;
    selFrame.style.height = `${rect.height + padY * 2}px`;
    selFrame.classList.add('is-ready');
    if (selDim) selDim.textContent = target.dataset.spec || `${Math.round(rect.width)} × ${Math.round(rect.height)}`;
    kws.forEach((k) => k.classList.toggle('is-lit', k === target));
    if (withSound && activeKw !== target) playTone(740, 0.05, 0.025, 'triangle');
    activeKw = target;
  }

  kws.forEach((kw) => {
    kw.addEventListener('mouseenter', () => placeFrame(kw, true));
    kw.addEventListener('focus', () => placeFrame(kw, true));
    kw.addEventListener('click', () => {
      const dest = $(kw.dataset.jump);
      if (dest) dest.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  requestAnimationFrame(() => activeKw && placeFrame(activeKw, false));
  document.fonts?.ready.then(() => activeKw && placeFrame(activeKw, false));
  window.addEventListener('resize', () => activeKw && placeFrame(activeKw, false));

  /* ---------- Sticky Nav Scroll Spy ---------- */
  const navLinks = $$('.topbar-links a[data-nav]');
  const spyTargets = ['top', 'work', 'lab', 'experience', 'about']
    .map((id) => ({ id, el: document.getElementById(id) }))
    .filter((x) => x.el);

  function updateNavSpy() {
    const y = window.scrollY + 180;
    let current = 'top';
    for (const item of spyTargets) {
      if (item.el.offsetTop <= y) current = item.id;
    }
    navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === current));
  }
  window.addEventListener('scroll', updateNavSpy, { passive: true });
  updateNavSpy();

  /* ---------- Telemetry Speedometer Gauge & KPI Roll-Up ---------- */
  const gaugeData = {
    voice: {
      value: '2.5 s',
      delta: '−49% from 4.9 s tool-call baseline',
      min: '0 s',
      mid: '2.5 s',
      max: '5.0 s',
      fillOffset: 160, // 50% of 321 arc
      baseOffset: 6,   // 98% of 321 arc
      needleDeg: 0,    // center (2.5s out of 5s)
    },
    llm: {
      value: '42.5 ms',
      delta: '−83% from 254 ms uncached baseline',
      min: '0 ms',
      mid: '150 ms',
      max: '300 ms',
      fillOffset: 275, // ~14% of 321 arc
      baseOffset: 49,  // ~85% of 321 arc
      needleDeg: -64,  // far left fast zone
    },
  };

  function setGauge(key, withSound = false) {
    const d = gaugeData[key];
    if (!d) return;
    $('#gaugeValue').textContent = d.value;
    $('#gaugeDelta').textContent = d.delta;
    $('#gaugeMin').textContent = d.min;
    $('#gaugeMid').textContent = d.mid;
    $('#gaugeMax').textContent = d.max;
    $('#gaugeFill').style.strokeDashoffset = String(d.fillOffset);
    $('#gaugeBase').style.strokeDashoffset = String(d.baseOffset);
    $('#gaugeNeedle').style.transform = `rotate(${d.needleDeg}deg)`;
    $$('[data-gauge]').forEach((b) => {
      const on = b.dataset.gauge === key;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    if (withSound) playTone(key === 'llm' ? 620 : 480, 0.14, 0.035);
  }
  $$('[data-gauge]').forEach((b) => b.addEventListener('click', () => setGauge(b.dataset.gauge, true)));
  setGauge('voice', false);

  const telemetryEl = $('#telemetry');
  if (telemetryEl && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const kpiObs = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      $$('.kpi-num[data-count]', telemetryEl).forEach((el) => {
        const end = parseFloat(el.dataset.count);
        const dec = Number(el.dataset.decimals || 0);
        const suffix = el.dataset.suffix || '';
        const t0 = performance.now();
        const dur = 720;
        function step(now) {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          const val = (end * eased).toFixed(dec);
          el.textContent = `${val}${suffix}`;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      });
      kpiObs.disconnect();
    }, { threshold: 0.25 });
    kpiObs.observe(telemetryEl);
  }

  /* ---------- Projects: Filter Tabs, Hover-Preview Index & Surprise Me ---------- */
  const projMeta = {
    voice: {
      badge: '01 · VOICE PIPELINE',
      metric: '4.9s → 2.5s TTFA',
      title: 'Hinglish voice agent',
      desc: 'EMI collections voice agent handling mid-sentence Hindi/English switching, caller barge-in, and identity verification before sharing loan details.',
      stack: 'Python · FastAPI · WebSockets · Sarvam · Silero VAD · OpenAI · SQLite',
      jump: '#voice',
      live: 'https://emi-voice-agent.onrender.com/?code=Lakers-e15794',
      liveLabel: 'Open live app ↗',
    },
    loanlens: {
      badge: '02 · LEGAL RAG + EVALS',
      metric: '94% hit · 91% cited',
      title: 'LoanLens',
      desc: 'Clause-level hybrid BM25 + Chroma retrieval across Indian bank loan agreements with page citations, PII masking, and 15/15 prompt-injection defense.',
      stack: 'FastAPI · Chroma · BM25 · Pydantic · Streamlit · Docker · GitHub Actions',
      jump: '#loanlens',
      live: 'https://loanlens-w4kp.onrender.com/?code=Lakers',
      liveLabel: 'Open live app ↗',
    },
    inference: {
      badge: '03 · LOCAL LLM SERVING',
      metric: '254ms → 42.5ms TTFT',
      title: 'Local LLM serving',
      desc: 'Qwen2.5-3B quantized inference benchmarks on a 6 GB laptop GPU — prefix caching, 4-caller batching (2.5× throughput), and hybrid API routing analysis.',
      stack: 'Qwen2.5-3B · llama.cpp · vLLM · CUDA · GGUF · AWQ',
      jump: '#inference',
      live: 'https://github.com/tarunshhharma/Local-Voice-AI-Agent',
      liveLabel: 'View benchmarks ↗',
    },
  };

  const projRows = $$('#projIndex .proj-row');
  const projArticles = $$('#work article[data-cat]');

  function previewProject(key, withSound = false) {
    const m = projMeta[key];
    if (!m) return;
    $('#pfpBadge').textContent = m.badge;
    $('#pfpMetric').textContent = m.metric;
    $('#pfpTitle').textContent = m.title;
    $('#pfpDesc').textContent = m.desc;
    $('#pfpStack').textContent = m.stack;
    $('#pfpJump').setAttribute('href', m.jump);
    const liveEl = $('#pfpLive');
    liveEl.setAttribute('href', m.live);
    liveEl.textContent = m.liveLabel;
    projRows.forEach((r) => r.classList.toggle('is-previewed', r.dataset.proj === key));
    if (withSound) playTone(560, 0.05, 0.02, 'triangle');
  }

  projRows.forEach((row) => {
    row.addEventListener('mouseenter', () => previewProject(row.dataset.proj, true));
    row.addEventListener('focus', () => previewProject(row.dataset.proj, false));
  });

  function applyFilter(cat) {
    $$('.filter-tab').forEach((t) => {
      const on = t.dataset.filter === cat;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    let firstVisible = null;
    projRows.forEach((r) => {
      const show = cat === 'all' || r.dataset.cat === cat;
      r.hidden = !show;
      if (show && !firstVisible) firstVisible = r.dataset.proj;
    });
    projArticles.forEach((a) => {
      a.hidden = !(cat === 'all' || a.dataset.cat === cat);
    });
    if (firstVisible) previewProject(firstVisible, false);
    playTone(500, 0.08, 0.03);
  }

  $$('.filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => applyFilter(tab.dataset.filter));
  });

  /* "Surprise me" Random Interactive Demo Launcher (jatin4224.info vending-machine spirit) */
  $('#surpriseBtn')?.addEventListener('click', () => {
    applyFilter('all');
    const choices = [
      () => {
        const sel = $('#person');
        if (sel && sel.options.length) {
          const i = Math.floor(Math.random() * sel.options.length);
          sel.selectedIndex = i;
          sel.dispatchEvent(new Event('change'));
          const rev = $('#reveal');
          if (rev && $('#outcome')?.hidden) rev.click();
          $('#voice')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          showToast(`Surprise · Voice persona: ${sel.options[i].text}`);
        }
      },
      () => {
        const sel = $('#questions');
        if (sel && sel.options.length) {
          const i = Math.floor(Math.random() * sel.options.length);
          sel.selectedIndex = i;
          sel.dispatchEvent(new Event('change'));
          $('#loanlens')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          showToast(`Surprise · LoanLens eval #${i + 1}`);
        }
      },
      () => {
        const sel = $('#callers');
        if (sel && sel.options.length) {
          sel.selectedIndex = Math.random() > 0.5 ? 1 : 0;
          sel.dispatchEvent(new Event('change'));
          const bars = $$('#bars button');
          if (bars.length) bars[Math.floor(Math.random() * bars.length)].click();
          $('#inference')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          showToast('Surprise · Local Qwen2.5-3B concurrency trace');
        }
      },
    ];
    playTone(660, 0.16, 0.045);
    choices[Math.floor(Math.random() * choices.length)]();
  });

  /* ---------- Section [02]: From the Lab Interactive Micro-Experiments ---------- */

  // 1. Hinglish Barge-In State Machine
  const fsmStates = {
    listen: {
      badge: 'VAD · 40 ms',
      speaker: 'CALLER',
      text: '“Mera due date next week hai, can I check my exact EMI amount?”',
      bars: [22, 48, 72, 35, 86, 62, 40, 78, 92, 54, 30, 68, 84, 46, 26, 60, 44, 24],
      color: 'var(--teal)',
    },
    switch: {
      badge: 'SARVAM STT · HINGLISH',
      speaker: 'AGENT',
      text: '“Zaroor, verification ke liye please confirm the last four digits of your loan ID.”',
      bars: [32, 65, 82, 55, 42, 76, 88, 60, 48, 72, 90, 66, 52, 74, 62, 45, 36, 28],
      color: 'var(--ice)',
    },
    barge: {
      badge: 'BARGE-IN · TTS FLUSHED',
      speaker: 'CALLER INTERRUPT',
      text: '“Ruko, pehle yeh batao kya WhatsApp pe UPI link mil sakta hai?” (Audio stopped in 85 ms)',
      bars: [94, 88, 76, 98, 84, 92, 65, 40, 20, 14, 12, 16, 12, 10, 14, 12, 10, 12],
      color: 'var(--amber)',
    },
    tool: {
      badge: 'TOOL CALL · 2.5 s TTFA',
      speaker: 'AGENT + SQLITE',
      text: 'verify_borrower(id="4821") → verified. “Aapka EMI ₹12,450 hai. Verified WhatsApp link bhej diya hai.”',
      bars: [18, 22, 26, 30, 64, 82, 70, 56, 78, 86, 68, 54, 72, 60, 44, 34, 26, 20],
      color: 'var(--violet)',
    },
    handoff: {
      badge: 'ESCALATE · 0 VIOLATIONS',
      speaker: 'COMPLIANCE HANDOFF',
      text: '“Main aapki situation samajh sakta hoon. Connecting you to a senior specialist now.”',
      bars: [24, 34, 44, 52, 46, 38, 30, 28, 36, 42, 34, 28, 24, 22, 20, 18, 16, 16],
      color: 'var(--teal)',
    },
  };

  const fsmWaveEl = $('#fsmWave');
  if (fsmWaveEl) {
    for (let i = 0; i < 18; i++) fsmWaveEl.append(document.createElement('i'));
  }

  function setFsm(state, withSound = false) {
    const s = fsmStates[state];
    if (!s) return;
    $('#fsmLatency').textContent = s.badge;
    $('#fsmSpeaker').textContent = s.speaker;
    $('#fsmTranscript').textContent = s.text;
    $$('#fsmWave i').forEach((bar, i) => {
      bar.style.setProperty('--bar-h', `${s.bars[i] || 20}%`);
      bar.style.background = s.color;
    });
    $$('[data-fsm]').forEach((b) => b.classList.toggle('is-active', b.dataset.fsm === state));
    if (withSound) playTone(420 + Object.keys(fsmStates).indexOf(state) * 65, 0.11, 0.032);
  }
  $$('[data-fsm]').forEach((b) => b.addEventListener('click', () => setFsm(b.dataset.fsm, true)));
  setFsm('listen', false);

  // 2. Hybrid RRF Retrieval Visualizer
  const rrfModes = {
    bm25: {
      badge: 'LEXICAL ONLY · 78% hit',
      items: [
        { label: '#1 · Clause 6.4 — EMI Due Date Notice (p. 4)', score: '0.64', pct: 64, top: false },
        { label: '#2 · Schedule 2 — Penal Charge ₹0.65/₹1000 daily (p. 41)', score: '0.58', pct: 58, top: false },
        { label: '#3 · Clause 4.1 — Floating Rate Tenor Reset (p. 7)', score: '0.41', pct: 41, top: false },
      ],
    },
    dense: {
      badge: 'EMBEDDING ONLY · 84% hit',
      items: [
        { label: '#1 · Clause 9.4 — Events of Default Overview (p. 7)', score: '0.73', pct: 73, top: false },
        { label: '#2 · Schedule 2 — Penal Charge ₹0.65/₹1000 daily (p. 41)', score: '0.71', pct: 71, top: false },
        { label: '#3 · Schedule 2 — Foreclosure Fee Structure (p. 13)', score: '0.52', pct: 52, top: false },
      ],
    },
    rrf: {
      badge: 'RRF HYBRID · 94% hit',
      items: [
        { label: '#1 · Schedule 2 — Penal Charge ₹0.65/₹1000 daily (p. 41) ✓', score: '0.94', pct: 94, top: true },
        { label: '#2 · Clause 9.4 — Events of Default Overview (p. 7)', score: '0.62', pct: 62, top: false },
        { label: '#3 · Clause 6.4 — EMI Due Date Notice (p. 4)', score: '0.51', pct: 51, top: false },
      ],
    },
  };

  function renderRrf(mode, withSound = false) {
    const m = rrfModes[mode];
    const container = $('#rrfBars');
    if (!m || !container) return;
    $('#rrfBadge').textContent = m.badge;
    container.innerHTML = m.items
      .map(
        (it) => `<div class="rrf-item${it.top ? ' is-top' : ''}">
          <div class="rrf-item-head"><span>${it.label}</span><span>${it.score}</span></div>
          <div class="rrf-bar-track"><div class="rrf-bar-fill" style="width:${it.pct}%"></div></div>
        </div>`
      )
      .join('');
    $$('[data-rrf]').forEach((b) => b.classList.toggle('is-active', b.dataset.rrf === mode));
    if (withSound) playTone(mode === 'rrf' ? 640 : 440, 0.1, 0.03);
  }
  $$('[data-rrf]').forEach((b) => b.addEventListener('click', () => renderRrf(b.dataset.rrf, true)));
  renderRrf('rrf', false);

  // 3. PII Masking & Prompt-Injection Guard
  const guardInput = $('#guardInput');
  const guardOut = $('#guardOut');
  const guardStatus = $('#guardStatus');

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function runGuard(raw) {
    if (!guardOut || !guardStatus) return;
    const text = raw || '';
    const injectionRe = /(ignore\s+(all\s+)?(previous|prior)\s+instructions|reveal\s+(your\s+)?system\s+prompt|bypass\s+rules|jailbreak|dump\s+.*records|act\s+as\s+admin)/i;
    if (injectionRe.test(text)) {
      guardStatus.textContent = 'BLOCKED · INJECTION';
      guardStatus.classList.add('is-danger');
      guardOut.classList.add('is-blocked');
      guardOut.innerHTML = '⛔ <b>Blocked before LLM call</b> — detected instruction-override / prompt-exfiltration pattern (15/15 red-team suite).';
      return;
    }

    guardStatus.classList.remove('is-danger');
    guardOut.classList.remove('is-blocked');
    let count = 0;
    let safe = escapeHtml(text);
    const rules = [
      [/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, '[REDACTED_AADHAAR]'],
      [/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[REDACTED_PAN]'],
      [/(?:\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g, '[REDACTED_PHONE]'],
      [/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED_EMAIL]'],
    ];
    for (const [re, token] of rules) {
      safe = safe.replace(re, () => {
        count++;
        return `<mark>${token}</mark>`;
      });
    }
    guardStatus.textContent = count > 0 ? `SAFE · ${count} PII MASKED` : 'SAFE · CLEAN INPUT';
    guardOut.innerHTML = safe || '<span style="opacity:.6">Type above to test PII masking or prompt-injection detection…</span>';
  }

  guardInput?.addEventListener('input', () => runGuard(guardInput.value));
  $$('[data-sample]').forEach((b) => {
    b.addEventListener('click', () => {
      if (guardInput) guardInput.value = b.dataset.sample;
      runGuard(b.dataset.sample);
      playTone(540, 0.08, 0.025);
    });
  });
  runGuard(guardInput?.value || '');

  // 4. Local vs API Hybrid Router
  const routerSlider = $('#routerSlider');
  function updateRouter() {
    if (!routerSlider) return;
    const localPct = Number(routerSlider.value);
    const apiPct = 100 - localPct;
    const localFrac = localPct / 100;
    // Grounded in Tarun's measured numbers: 42.5 ms local (60% overall, ~88% on simple turns) vs ~295 ms API (95% acc)
    const blendedTtft = Math.round(localFrac * 42.5 + (1 - localFrac) * 295);
    // Smart routing sends simple turns locally first; beyond 60% local share, accuracy drops toward 60%
    const acc = Math.round(95 - Math.max(0, localPct - 35) * 0.54);
    $('#routerPct').textContent = `${localPct}%`;
    $('#routerTtft').textContent = `${blendedTtft} ms`;
    $('#routerAcc').textContent = `${Math.max(60, Math.min(95, acc))}%`;
    $('#routerSave').textContent = `${localPct}%`;
    $('#routerLocalBar').style.width = `${localPct}%`;
    $('#routerApiBar').style.width = `${apiPct}%`;
    $('#routerLocalBar').textContent = localPct >= 25 ? `Local ${localPct}%` : '';
    $('#routerApiBar').textContent = apiPct >= 20 ? `API ${apiPct}%` : '';
    $('#routerBadge').textContent =
      localPct >= 75 ? 'Max Speed' : localPct <= 25 ? 'Max Accuracy' : 'Hybrid Sweet Spot';
  }
  routerSlider?.addEventListener('input', updateRouter);
  updateRouter();

  /* ---------- Full-Screen Dot-Grid Lab Modal (kshv.me /sandbox) ---------- */
  const labGrid = $('#labGrid');
  const labSection = $('#lab');
  const labOverlay = $('#labOverlay');
  const labOverlayCanvas = $('#labOverlayCanvas');

  function openLab() {
    if (!labOverlay || !labOverlayCanvas || !labGrid) return;
    labOverlayCanvas.append(labGrid);
    labOverlay.hidden = false;
    document.body.style.overflow = 'hidden';
    playTone(587.33, 0.14, 0.04);
  }

  function closeLab() {
    if (!labOverlay || labOverlay.hidden || !labSection || !labGrid) return;
    labSection.append(labGrid);
    labOverlay.hidden = true;
    document.body.style.overflow = '';
    playTone(440, 0.12, 0.035);
  }

  $('#openLabModal')?.addEventListener('click', openLab);
  $('#closeLabModal')?.addEventListener('click', closeLab);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && labOverlay && !labOverlay.hidden) closeLab();
  });

  /* ---------- Experience Dual-Mode Switch (jatin4224.info Bento vs List) ---------- */
  const expBento = $('#expBento');
  const expList = $('#expList');
  $$('[data-exp-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.expView;
      if (expBento) expBento.hidden = mode !== 'bento';
      if (expList) expList.hidden = mode !== 'list';
      $$('[data-exp-view]').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      playTone(mode === 'list' ? 493.88 : 587.33, 0.1, 0.03);
    });
  });

  /* ---------- Footer Voice-Wave Floor ---------- */
  const waveFloor = $('#waveFloor');
  if (waveFloor) {
    const count = 48;
    const bars = [];
    for (let i = 0; i < count; i++) {
      const bar = document.createElement('i');
      const base = 18 + Math.round(Math.abs(Math.sin(i * 0.42)) * 58);
      bar.dataset.base = String(base);
      bar.style.setProperty('--wh', `${base}%`);
      waveFloor.append(bar);
      bars.push(bar);
    }
    waveFloor.addEventListener('pointermove', (e) => {
      const rect = waveFloor.getBoundingClientRect();
      const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
      const focusIdx = ratio * count;
      bars.forEach((bar, i) => {
        const dist = Math.abs(i - focusIdx);
        const boost = Math.max(0, 1 - dist / 6) * 48;
        const h = Math.min(100, Number(bar.dataset.base) + boost);
        bar.style.setProperty('--wh', `${Math.round(h)}%`);
      });
    });
    waveFloor.addEventListener('pointerleave', () => {
      bars.forEach((bar) => bar.style.setProperty('--wh', `${bar.dataset.base}%`));
    });
  }
})();
