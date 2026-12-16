/* Night Campsite (2026) — sound, made in the browser with Web Audio.
 *
 * Nothing is recorded or downloaded. The fire is filtered noise with short
 * crackles whose rate follows the fire's strength; a low wind and a cricket
 * sit underneath. Indoors everything passes through a low-pass filter, which
 * opens when the door does. Sound starts off and only starts on request.
 */
(function () {
  "use strict";

  var ctx = null, master = null, muffle = null, on = false;
  var crackleBuf = null, nextChirp = 0, crackAcc = 0, outside = 0;

  function noiseBuffer(seconds, brown) {
    var len = Math.round(ctx.sampleRate * seconds), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0), last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return b;
  }

  function loop(buf, filterType, freq, q, gain, dest) {
    var src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    var f = ctx.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    var gn = ctx.createGain(); gn.gain.value = gain;
    src.connect(f); f.connect(gn); gn.connect(dest); src.start();
    return gn;
  }

  var bed = null, wind = null, windLfo = null;

  function build() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    muffle = ctx.createBiquadFilter(); muffle.type = "lowpass"; muffle.frequency.value = 520 + outside * 13000; muffle.Q.value = 0.4;
    muffle.connect(master); master.connect(ctx.destination);
    bed = loop(noiseBuffer(4, true), "bandpass", 480, 0.6, 0.0, muffle);
    wind = loop(noiseBuffer(5, false), "lowpass", 340, 0.3, 0.018, muffle);
    windLfo = ctx.createOscillator(); windLfo.frequency.value = 0.06;
    var depth = ctx.createGain(); depth.gain.value = 0.012; windLfo.connect(depth); depth.connect(wind.gain); windLfo.start();
    crackleBuf = noiseBuffer(0.08, false);
    return true;
  }

  function crackle(strength) {
    var t = ctx.currentTime + Math.random() * 0.02;
    var src = ctx.createBufferSource(); src.buffer = crackleBuf; src.playbackRate.value = 0.6 + Math.random() * 1.2;
    var hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1400 + Math.random() * 3800;
    var g = ctx.createGain(), peak = (0.05 + Math.random() * Math.random() * 0.22) * strength, dur = 0.012 + Math.random() * 0.05;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.0015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    var out = g;
    if (ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = (Math.random() - 0.5) * 0.5; g.connect(p); out = p; }
    src.connect(hp); hp.connect(g); out.connect(muffle);
    src.start(t); src.stop(t + dur + 0.02);
  }

  function chirp() {
    var t = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
    osc.frequency.value = 4100 + Math.random() * 300;
    g.gain.value = 0;
    for (var k = 0; k < 3; k++) {
      var s = t + k * 0.07;
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.0045, s + 0.01); g.gain.linearRampToValueAtTime(0, s + 0.045);
    }
    var out = g;
    if (ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = Math.random() < 0.5 ? -0.6 : 0.55; g.connect(p); out = p; }
    osc.connect(g); out.connect(muffle); osc.start(t); osc.stop(t + 0.3);
  }

  window.NC_SOUND = {
    supported: !!(window.AudioContext || window.webkitAudioContext),
    get on() { return on; },
    enable: function () {
      if (!ctx && !build()) return false;
      if (ctx.state === "suspended") ctx.resume();
      on = true;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0.7, ctx.currentTime, 0.6);
      return true;
    },
    disable: function () {
      on = false;
      if (!ctx) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      setTimeout(function () { if (!on && ctx.state === "running") ctx.suspend(); }, 900);
    },
    // outside: 0 indoors (muffled) .. 1 outside
    setOutside: function (v) {
      outside = v;
      if (ctx) muffle.frequency.setTargetAtTime(520 + v * 13000, ctx.currentTime, 0.35);
    },
    // called every frame with the fire's strength
    update: function (dt, strength) {
      if (!on || !ctx || ctx.state !== "running") return;
      bed.gain.setTargetAtTime(0.05 + 0.05 * strength, ctx.currentTime, 0.1);
      crackAcc += dt * (2 + 10 * strength * strength);
      var guard = 0;
      while (crackAcc > 1 && guard++ < 4) { crackAcc -= Math.random() * 2; crackle(strength); }
      if (ctx.currentTime > nextChirp) { chirp(); nextChirp = ctx.currentTime + 1.1 + Math.random() * 2.4; }
    }
  };
})();
