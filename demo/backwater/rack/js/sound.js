// Quiet rack sounds, made in the browser. Off until the shopper turns them on.
let ac, on = false, last = 0;
const noise = () => { const b = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(); s.buffer = b; return s; };
function hit(freq, q, vol, len, type = 'bandpass') {
  if (!on) return; const t = ac.currentTime, s = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
  f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  s.connect(f).connect(g).connect(ac.destination); s.start(t); s.stop(t + len);
}
export const sound = {
  toggle() { on = !on; if (on) { ac ||= new AudioContext(); ac.resume(); } return on; },
  wood() { hit(620, 9, .5, .07); hit(1500, 6, .16, .04); },
  metal(v) { const n = performance.now(); if (n - last < 70) return; last = n; hit(3800, 5, Math.min(.05, v * .003), .11); },
  cloth() { hit(900, .5, .05, .32, 'lowpass'); },
  click() { hit(2400, 4, .2, .03); },
};
