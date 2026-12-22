export function createAudio() {
  let ctx = null, master = null, noiseBuf = null, windFilter = null, windGain = null;
  let muted = false, started = false, indoorBlend = 0, guzhengTimer = 4.5;

  function ensureInit() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.65;
    master.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    startWind();
    started = true;
  }

  function startWind() {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass'; windFilter.frequency.value = 360; windFilter.Q.value = 1.4;
    const lfo = ctx.createOscillator(), lfoGain = ctx.createGain();
    lfo.frequency.value = 0.14; lfoGain.gain.value = 120;
    lfo.connect(lfoGain); lfoGain.connect(windFilter.frequency);
    windGain = ctx.createGain(); windGain.gain.value = 0.055;
    src.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);
    src.start(); lfo.start();
  }

  function update(dt, isIndoor, gust = 1) {
    if (!started || !ctx || !windFilter || !windGain) return;
    indoorBlend += ((isIndoor ? 1 : 0) - indoorBlend) * Math.min(1, dt * 4.5);
    const targetFreq = 360 * gust * (1 - indoorBlend * 0.58) + 120 * indoorBlend;
    const targetGain = (0.048 * gust) * (1 - indoorBlend * 0.72);
    windFilter.frequency.setTargetAtTime(targetFreq, ctx.currentTime, 0.12);
    windGain.gain.setTargetAtTime(muted ? 0 : targetGain, ctx.currentTime, 0.12);

    // Sparse meditative pentatonic guzheng/chime background phrase
    if (!muted) {
      guzhengTimer -= dt;
      if (guzhengTimer <= 0) {
        playGuzhengNote();
        guzhengTimer = 5.5 + Math.random() * 6.5;
      }
    }
  }

  function playGuzhengNote() {
    if (!started || muted || !ctx) return;
    const scale = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33]; // D minor pentatonic
    const freq = scale[(Math.random() * scale.length) | 0];
    const now = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0005, now);
    g.gain.linearRampToValueAtTime(0.028, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0004, now + 2.4);
    osc.connect(g); g.connect(master);
    osc.start(now); osc.stop(now + 2.5);
  }

  function playFootstep(surface = 'snow', sprint = false) {
    if (!started || muted || !ctx) return;
    const now = ctx.currentTime;
    const vol = sprint ? 0.14 : 0.09;
    if (surface === 'ice') {
      const thump = ctx.createOscillator(), thumpG = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(175 + Math.random() * 25, now);
      thump.frequency.exponentialRampToValueAtTime(68, now + 0.075);
      thumpG.gain.setValueAtTime(0.001, now);
      thumpG.gain.linearRampToValueAtTime(vol * 0.72, now + 0.008);
      thumpG.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
      thump.connect(thumpG); thumpG.connect(master);
      thump.start(now); thump.stop(now + 0.09);

      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(1250 + Math.random() * 180, now); bp.Q.value = 1.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(vol * 0.62, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);
      src.connect(bp); bp.connect(g); g.connect(master);
      src.start(now, Math.random() * 0.8, 0.11);
      if (Math.random() < 0.25) {
        const ping = ctx.createOscillator(), pg = ctx.createGain();
        ping.type = 'sine'; ping.frequency.setValueAtTime(740 + Math.random() * 120, now);
        pg.gain.setValueAtTime(0.015, now); pg.gain.exponentialRampToValueAtTime(0.0005, now + 0.09);
        ping.connect(pg); pg.connect(master); ping.start(now); ping.stop(now + 0.095);
      }
      return;
    }
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter(), g = ctx.createGain();
    if (surface === 'snow') {
      filter.type = 'bandpass'; filter.frequency.setValueAtTime(1050 + Math.random() * 250, now); filter.Q.value = 1.0;
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(vol, now + 0.022);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    } else {
      filter.type = 'lowpass'; filter.frequency.setValueAtTime(surface === 'wood' ? 680 : 920, now);
      g.gain.setValueAtTime(vol * 0.8, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    }
    src.connect(filter); filter.connect(g); g.connect(master);
    src.start(now, Math.random() * 0.8, 0.18);
  }

  function playDiscoveryChime() {
    if (!started || muted || !ctx) return;
    const now = ctx.currentTime;
    [587.33, 659.25, 880.0, 987.77, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, now + i * 0.08);
      g.gain.setValueAtTime(0.001, now + i * 0.08); g.gain.linearRampToValueAtTime(0.09, now + i * 0.08 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.08 + 1.1);
      osc.connect(g); g.connect(master); osc.start(now + i * 0.08); osc.stop(now + i * 0.08 + 1.15);
    });
  }

  function playTempleBell() {
    if (!started || muted || !ctx) return;
    const now = ctx.currentTime;
    [[146.8, 0.16, 4.2], [293.6, 0.09, 3.0], [440.0, 0.04, 2.2]].forEach(([f, amp, dur]) => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(amp, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0006, now + dur);
      osc.connect(g); g.connect(master); osc.start(now); osc.stop(now + dur + 0.1);
    });
  }

  function playFireworkBoom() {
    if (!started || muted || !ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(340, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.14, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
    src.connect(lp); lp.connect(g); g.connect(master);
    src.start(now, Math.random() * 0.5, 0.6);
  }

  function playSnowballImpact() {
    if (!started || muted || !ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, now);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(lp); lp.connect(g); g.connect(master); src.start(now, 0, 0.18);
  }

  function toggleMute() {
    ensureInit(); muted = !muted;
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.65, ctx.currentTime, 0.05);
    return muted;
  }

  return { ensureInit, update, playFootstep, playDiscoveryChime, playTempleBell, playFireworkBoom, playSnowballImpact, toggleMute, isMuted: () => muted };
}
