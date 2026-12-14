/* Ultra Foot Quiz : ambiance de match.
   1. Si un enregistrement existe dans /sounds/ambiance.mp3 (ou .ogg / .m4a), il est joué en boucle.
   2. Sinon, une ambiance de stade est synthétisée : foule (bruit formantique + réverbération de tribune),
      tambours d'ultras, clappings, chants à plusieurs voix, cornes, sifflet lointain, clameurs.
   Effets : sifflet d'arbitre (coup d'envoi / fin), "BUT !" (clameur), "ohhh" (raté), tic-tac. */
(function () {
  let ctx = null, master, sfxBus, crowdBus, reverb, reverbSend;
  let crowd = null, fileAudio = null, fileState = 'unknown';
  const settings = { sfx: true, ambiance: true, volume: 0.5 };
  let intensity = 0.45;
  const FILES = ['sounds/ambiance.mp3', 'sounds/ambiance.ogg', 'sounds/ambiance.m4a'];

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 4; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
      crowdBus = ctx.createGain(); crowdBus.gain.value = 0; crowdBus.connect(master);
      reverb = ctx.createConvolver(); reverb.buffer = impulse(3.2, 2.6);
      reverbSend = ctx.createGain(); reverbSend.gain.value = 1; reverbSend.connect(reverb); reverb.connect(crowdBus);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // réponse impulsionnelle d'une grande enceinte ouverte (stade)
  function impulse(seconds, decay) {
    const len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < 400 ? i / 400 : 1);
    }
    return buf;
  }
  function noiseBuffer(seconds, type) {
    const len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let b0 = 0, b1 = 0, b2 = 0, last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else if (type === 'white') d[i] = w * 0.5;
        else { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.11; }
      }
    }
    return buf;
  }
  const rand = (a, b) => a + Math.random() * (b - a);

  // ------------------------------------------------------------------ fichier enregistré (prioritaire)
  function tryFile(i) {
    i = i || 0;
    if (i >= FILES.length) { fileState = 'none'; startSynth(); return; }
    const a = new Audio(); a.loop = true; a.preload = 'auto'; a.crossOrigin = 'anonymous';
    let done = false;
    a.addEventListener('canplaythrough', () => {
      if (done) return; done = true; fileState = 'ok'; fileAudio = a;
      const src = ctx.createMediaElementSource(a); src.connect(crowdBus);
      a.play().catch(() => {}); fadeCrowd();
    }, { once: true });
    a.addEventListener('error', () => { if (done) return; done = true; tryFile(i + 1); }, { once: true });
    a.src = FILES[i];
  }

  // ------------------------------------------------------------------ foule synthétisée
  function startSynth() {
    if (crowd) return;
    const pink = noiseBuffer(8, 'pink'), brown = noiseBuffer(8, 'brown');
    const nodes = [], timers = [];
    const dry = ctx.createGain(); dry.gain.value = 0.55; dry.connect(crowdBus);
    const wet = ctx.createGain(); wet.gain.value = 0.75; wet.connect(reverbSend);
    const out = ctx.createGain(); out.connect(dry); out.connect(wet);

    const loop = (buf, rate) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate || 1; s.loopStart = Math.random(); s.start(0, Math.random() * 6); nodes.push(s); return s; };

    // grondement des tribunes
    const rumble = ctx.createBiquadFilter(); rumble.type = 'lowpass'; rumble.frequency.value = 260;
    const rumbleG = ctx.createGain(); rumbleG.gain.value = 0.5;
    loop(brown, 0.8).connect(rumble); rumble.connect(rumbleG); rumbleG.connect(out);

    // brouhaha de milliers de voix : bandes formantiques modulées indépendamment
    const voices = [];
    [[420, 1.2], [720, 1.4], [1150, 1.8], [1900, 2.4], [2700, 3]].forEach(([f, q], i) => {
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const g = ctx.createGain(); g.gain.value = [0.5, 0.45, 0.32, 0.16, 0.07][i];
      loop(pink, rand(0.9, 1.1)).connect(bp); bp.connect(g); g.connect(out);
      const lfo = ctx.createOscillator(); lfo.frequency.value = rand(0.08, 0.35);
      const lg = ctx.createGain(); lg.gain.value = g.gain.value * 0.35;
      lfo.connect(lg); lg.connect(g.gain); lfo.start(); nodes.push(lfo);
      voices.push({ bp, g, base: g.gain.value, f });
    });

    crowd = { nodes, timers, out, rumbleG, voices };
    schedule(drumAndClaps, rand(2, 4));
    schedule(chant, rand(6, 10));
    schedule(horn, rand(12, 20));
    schedule(farWhistle, rand(18, 30));
    schedule(randomRoar, rand(8, 14));
    fadeCrowd();
  }
  function schedule(fn, sec) { if (!crowd) return; crowd.timers.push(setTimeout(() => { if (crowd) fn(); }, sec * 1000)); }

  // tambour d'ultras
  function drum(t, vol) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.18);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(0.1, 'white');
    const nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 900;
    const ng = ctx.createGain(); ng.gain.setValueAtTime(vol * 0.5, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g); n.connect(nf); nf.connect(ng); g.connect(crowd.out); ng.connect(crowd.out);
    o.start(t); o.stop(t + 0.5); n.start(t);
  }
  // clapping d'une tribune : plusieurs centaines de mains, légèrement désynchronisées
  function clap(t, vol) {
    for (let k = 0; k < 6; k++) {
      const tt = t + rand(-0.025, 0.035);
      const n = ctx.createBufferSource(); n.buffer = noiseBuffer(0.12, 'white');
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = rand(900, 1800); bp.Q.value = 1.1;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(vol / 3, tt + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.09);
      n.connect(bp); bp.connect(g); g.connect(crowd.out); n.start(tt);
    }
  }
  function drumAndClaps() {
    const t0 = ctx.currentTime + 0.1, beat = rand(0.42, 0.5);
    const patterns = [[0, 2, 4, 5, 6], [0, 1, 2, 4, 6], [0, 2, 3, 4, 6, 7]];
    const p = patterns[Math.floor(Math.random() * patterns.length)];
    const bars = 3 + Math.floor(Math.random() * 4);
    for (let b = 0; b < bars; b++) p.forEach((step) => {
      const t = t0 + (b * 8 + step) * beat / 2;
      drum(t, 0.5); clap(t + 0.005, 0.35);
    });
    schedule(drumAndClaps, bars * 4 * beat + rand(5, 12));
  }
  // chant de tribune : chœur de voix désaccordées sur une mélodie simple
  const MELODIES = [
    [[0, 1], [0, 0.5], [4, 0.5], [7, 1], [4, 1], [0, 2]],
    [[7, 0.75], [7, 0.25], [9, 0.5], [7, 0.5], [4, 1], [5, 0.5], [4, 0.5], [2, 2]],
    [[0, 0.5], [0, 0.5], [0, 0.5], [2, 0.5], [4, 1], [4, 1], [2, 0.5], [0, 1.5]],
  ];
  function chant() {
    const mel = MELODIES[Math.floor(Math.random() * MELODIES.length)];
    const root = rand(185, 215), tempo = rand(0.42, 0.5), reps = 2 + Math.floor(Math.random() * 2);
    let t = ctx.currentTime + 0.1;
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 750; f1.Q.value = 1.6;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1150; f2.Q.value = 2;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
    const env = ctx.createGain(); env.gain.value = 0;
    const mix = ctx.createGain(); mix.gain.value = 0.11;
    f1.connect(lp); f2.connect(lp); lp.connect(env); env.connect(mix); mix.connect(crowd.out);
    const oscs = [];
    for (let v = 0; v < 14; v++) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.detune.value = rand(-28, 28) + (v % 3 === 0 ? -1200 : 0);
      const vib = ctx.createOscillator(); vib.frequency.value = rand(4.5, 6.5);
      const vg = ctx.createGain(); vg.gain.value = rand(3, 7); vib.connect(vg); vg.connect(o.frequency);
      o.connect(f1); o.connect(f2); oscs.push([o, vib]);
    }
    for (let r = 0; r < reps; r++) mel.forEach(([semi, dur]) => {
      const f = root * Math.pow(2, semi / 12), d = dur * tempo * 2;
      oscs.forEach(([o]) => o.frequency.setTargetAtTime(f * (1 + rand(-0.006, 0.006)), t, 0.03));
      env.gain.setTargetAtTime(1, t, 0.04);
      env.gain.setTargetAtTime(0.55, t + d * 0.6, 0.06);
      t += d;
    });
    env.gain.setTargetAtTime(0, t, 0.3);
    oscs.forEach(([o, vib]) => { o.start(); vib.start(); o.stop(t + 1.5); vib.stop(t + 1.5); });
    swell(0.25, (t - ctx.currentTime));
    schedule(chant, (t - ctx.currentTime) + rand(10, 18));
  }
  // corne de supporter lointaine
  function horn() {
    const t = ctx.currentTime + 0.05, d = rand(0.8, 1.6);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.05); g.gain.setValueAtTime(0.06, t + d - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600;
    [233, 294].forEach((f) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f * rand(0.98, 1.02); o.connect(lp); o.start(t); o.stop(t + d); });
    lp.connect(g); g.connect(crowd.out);
    schedule(horn, rand(15, 30));
  }
  function farWhistle() { whistle([0.35], 0.25, crowd.out); schedule(farWhistle, rand(25, 45)); }
  function randomRoar() { swell(rand(0.25, 0.6), rand(1.2, 2.5)); schedule(randomRoar, rand(9, 18)); }

  // clameur : la foule monte puis retombe
  function swell(amount, dur) {
    if (!ctx || !crowd) return;
    const now = ctx.currentTime;
    crowd.voices.forEach((v) => {
      v.g.gain.cancelScheduledValues(now);
      v.g.gain.setTargetAtTime(v.base * (1 + amount * 2.2), now, 0.12);
      v.g.gain.setTargetAtTime(v.base, now + dur, 0.7);
      v.bp.frequency.setTargetAtTime(v.f * (1 + amount * 0.35), now, 0.2);
      v.bp.frequency.setTargetAtTime(v.f, now + dur, 0.9);
    });
    crowd.rumbleG.gain.setTargetAtTime(0.5 * (1 + amount), now, 0.2);
    crowd.rumbleG.gain.setTargetAtTime(0.5, now + dur, 0.8);
  }
  // "ohhh" de déception
  function groan() {
    if (!ctx || !crowd) return;
    const now = ctx.currentTime;
    crowd.voices.forEach((v) => {
      v.g.gain.cancelScheduledValues(now);
      v.g.gain.setTargetAtTime(v.base * 2, now, 0.08);
      v.g.gain.setTargetAtTime(v.base, now + 1.3, 0.6);
      v.bp.frequency.cancelScheduledValues(now);
      v.bp.frequency.setValueAtTime(v.f * 1.1, now);
      v.bp.frequency.linearRampToValueAtTime(v.f * 0.55, now + 1.1);
      v.bp.frequency.setTargetAtTime(v.f, now + 1.3, 0.6);
    });
  }

  function stopCrowd() {
    if (fileAudio) { fileAudio.pause(); }
    if (crowd) {
      const c = crowd; crowd = null;
      c.timers.forEach(clearTimeout);
      setTimeout(() => c.nodes.forEach((n) => { try { n.stop(); } catch (e) {} }), 1500);
    }
    if (ctx) crowdBus.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
  }
  function startCrowd() {
    if (!ensure()) return;
    if (fileState === 'ok' && fileAudio) { fileAudio.play().catch(() => {}); fadeCrowd(); return; }
    if (fileState === 'unknown') { fileState = 'probing'; tryFile(0); return; }
    if (fileState === 'none') startSynth();
  }
  function fadeCrowd(level) {
    if (level != null) intensity = level;
    if (!ctx) return;
    const k = fileState === 'ok' ? 1.2 : 0.9;
    crowdBus.gain.setTargetAtTime(intensity * settings.volume * k, ctx.currentTime, 0.6);
  }

  // ------------------------------------------------------------------ sifflet d'arbitre
  function whistle(blasts, level, dest) {
    if (!ensure()) return;
    if (!dest && !settings.sfx) return;
    let t = ctx.currentTime + 0.05;
    blasts.forEach((len) => {
      const osc = ctx.createOscillator(); osc.frequency.value = 2900;
      const trill = ctx.createOscillator(); trill.frequency.value = 38;
      const depth = ctx.createGain(); depth.gain.value = 170;
      trill.connect(depth); depth.connect(osc.frequency);
      const osc2 = ctx.createOscillator(); osc2.frequency.value = 3150; depth.connect(osc2.frequency);
      const g = ctx.createGain(); g.gain.value = 0;
      const g2 = ctx.createGain(); g2.gain.value = 0.35;
      const n = ctx.createBufferSource(); n.buffer = noiseBuffer(len + 0.2, 'pink');
      const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 3000; nf.Q.value = 2;
      const ng = ctx.createGain(); ng.gain.value = 0.25;
      osc.connect(g); osc2.connect(g2); g2.connect(g); n.connect(nf); nf.connect(ng); ng.connect(g);
      g.connect(dest || sfxBus);
      if (!dest) { const s = ctx.createGain(); s.gain.value = 0.25; g.connect(s); s.connect(reverbSend); }
      const peak = (level || 0.22) * Math.max(0.4, settings.volume * 1.4);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.02);
      g.gain.setValueAtTime(peak, t + len - 0.04); g.gain.linearRampToValueAtTime(0, t + len);
      osc.frequency.setValueAtTime(2750, t); osc.frequency.linearRampToValueAtTime(2950, t + 0.05);
      [osc, osc2, trill, n].forEach((s) => { s.start(t); s.stop(t + len + 0.05); });
      t += len + 0.12;
    });
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    if (!settings.sfx || !ensure()) return;
    const t = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol || 0.15, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
  }
  // filet qui tremble + clameur "BUUUT"
  function goalRoar() {
    if (!ensure() || !settings.sfx) return;
    const t = ctx.currentTime;
    const n = ctx.createBufferSource(); n.buffer = noiseBuffer(2.5, 'pink');
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.setValueAtTime(700, t); bp.frequency.linearRampToValueAtTime(1300, t + 0.5); bp.Q.value = 0.9;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35 * settings.volume + 0.08, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    n.connect(bp); bp.connect(g); g.connect(sfxBus); g.connect(reverbSend); n.start(t);
  }

  window.Sound = {
    configure(opts) {
      Object.assign(settings, opts);
      if (ctx) { if (settings.ambiance && settings.volume > 0) { if (crowd || fileAudio) fadeCrowd(); } else stopCrowd(); }
    },
    unlock() { ensure(); if (settings.ambiance && settings.volume > 0) startCrowd(); },
    startAmbiance() { if (settings.ambiance && settings.volume > 0) { ensure(); startCrowd(); fadeCrowd(); } },
    stopAmbiance: stopCrowd,
    setIntensity(level) { fadeCrowd(level); },
    kickoff() { whistle([0.16, 0.85]); if (crowd) swell(0.7, 2.4); },
    fullTime() { whistle([0.35, 0.35, 1.1]); if (crowd) swell(0.9, 3.5); },
    correct() { goalRoar(); tone(660, 0.14, 'triangle', 0.12); tone(990, 0.22, 'triangle', 0.12, 0.09); if (crowd) swell(1, 2.2); },
    wrong() { tone(220, 0.35, 'sawtooth', 0.06, 0, 140); groan(); },
    tick() { tone(1400, 0.04, 'square', 0.03); },
    click() { tone(520, 0.05, 'triangle', 0.06); },
    badge() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.13, i * 0.09)); },
  };
})();
