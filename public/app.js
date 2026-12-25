import { getManifest, download, retry } from '/media.js';

/* ---------- Things you may want to edit ---------- */

const PASSCODE = '2612';
// 26 December 2026, 12:00 AM India time.
const OPEN_AT = Date.UTC(2026, 11, 25, 18, 30);

const PHOTOS = [
  ['01', 524, 520, 'Teri yeh cute si wink aur mere gaal par tera haath... is pal mein poori duniya tham si jaati hai. 💖'],
  ['02', 720, 469, 'Khule aasman ke neeche aur tere saath — har simple din ek khoobsurat yaad ban jaata hai. 🌿'],
  ['03', 324, 674, 'Chahe video call ho ya saamne, teri ek muskaan mera poora din bana deti hai. (Aur mera pink bow toh dekho! 😂🎀)'],
  ['04', 405, 720, 'Saath mein bina filter ke bhi hum dono ki chemistry bilkul perfect lagti hai. 🫶'],
  ['05', 405, 720, 'Meri favorite smile, meri best friend, aur mera sabse sukoon bhara ghar. ✨'],
  ['06', 405, 720, 'Aankhein band karke bhi jo roshni failaye... woh bas tu hi hai, Aanya. 🌸'],
  ['07', 720, 405, 'Tere saath ki yeh chhoti-chhoti masti aur candid clicks mujhe hamesha yaad rahengi. 💫'],
  ['08', 720, 405, 'Dimples, masti aur dher saara pyaar — teri dosti meri zindagi ka sabse pyaara tohfa hai. 💕'],
  ['09', 405, 720, 'Hamesha aise hi khilti aur muskurati rehna, kyunki teri hasi hi meri asli khushi hai. 🎂'],
];

const BALLOONS = [
  { wish: 'Is saal har woh cheez mile jo tum chupke se maangti ho.' },
  { ask: 'Kya hum dono hamesha aise hi best friends & soulmates rahenge?', yes: 'Yayyy! Mujhe pata tha! Forever team! 💖' },
  { wish: 'Teri hasi is saal sabse zyada sunayi de, aur wajah aksar main banoon.' },
  { ask: 'Kya tum maanti ho ki main tumhari sabse cute photos click karta hoon?', yes: 'Good! Camera credit ab se mujhe! 📸😂' },
  { wish: 'Har mushkil din ke baad ek aisi shaam aaye jisme sab theek lage.' },
  { ask: 'Kya is birthday par mujhe ek mast wali treat milegi?', yes: 'Done! Screenshot le liya maine! 🍕🎉' },
  { wish: 'Nayi jagah, nayi photos, aur har frame mein hum dono.' },
  { ask: 'Kya late-night calls aur humari masti tumhari favorite memory hai?', yes: 'Aww, mera bhi favorite time wahi hota hai! ✨' },
  { wish: 'Neend poori, khana mast, aur tension bilkul zero.' },
  { ask: 'Kya tum aaj sabse zyada khush rehne ka promise karti ho?', yes: 'Perfect! Hamesha aise hi muskurati rehna! 🌸' },
];

const REWARDS = [
  ['Treat', '🍕 Free Treat Promise — jo tum bolo!'],
  ['Movie', '🎬 Movie Night + Snacks meri taraf se!'],
  ['Gossip', '📞 Late-Night Unlimited Gossip Coupon!'],
  ['Note', '💌 Ek Extra Long Appreciation Note!'],
  ['Photos', '📸 Personal Photographer Pass (unlimited photos)!'],
  ['Hug', '🤗 Ek Tight Wala Birthday Hug (redeem anytime)!'],
];

const STAMPS = {
  countdown: ['26 December', 'Entry mil gayi'],
  candles: ['Wish', 'Maang li'],
  photos: ['Yaadein', 'Dekh li'],
  video: ['Video', 'Dekh liya'],
  balloons: ['10 Balloon', 'Phod diye'],
  wheel: ['Coupon', 'Jeet liya'],
};

const TITLES = {
  countdown: 'Countdown', candles: 'Candles', photos: 'Photos', video: 'Video',
  balloons: 'Balloons', wheel: 'Coupon', letter: 'Message',
};

/* ---------- Helpers ---------- */

const $ = (id) => document.getElementById(id);
const preview = new URLSearchParams(location.search).has('preview');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ORDER = ['cover', ...Object.keys(TITLES)];

// The fine looping lines printed on passports and banknotes.
function rosette(petals, rings) {
  let paths = '';
  for (let k = 0; k < rings; k++) {
    let d = '';
    for (let i = 0; i <= 360; i++) {
      const t = (i / 360) * Math.PI * 2;
      const r = 78 + 18 * Math.sin(petals * t + (k / rings) * Math.PI * 2);
      d += `${i ? 'L' : 'M'}${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`;
    }
    paths += `<path d="${d}Z"/>`;
  }
  return `<svg class="rosette" viewBox="-100 -100 200 200" aria-hidden="true">${paths}</svg>`;
}
document.querySelectorAll('[data-rosette]').forEach((el) => el.insertAdjacentHTML('afterbegin', rosette(12, 7)));

/* ---------- Confetti ---------- */

const canvas = $('confetti');
const ctx = canvas.getContext('2d');
let bits = [];
let drawing = false;
const fit = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
addEventListener('resize', fit);
fit();

function confetti(count = 90, x = null, y = null) {
  if (calm) return;
  const colors = ['#e0527b', '#f7a8be', '#f0a830', '#fff4ee', '#c22f59', '#7fa650'];
  for (let i = 0; i < count; i++) {
    const burst = x !== null;
    const a = Math.random() * Math.PI * 2;
    const v = 2 + Math.random() * 6;
    bits.push({
      x: burst ? x : Math.random() * canvas.width, y: burst ? y : -20 - Math.random() * canvas.height * 0.4,
      vx: burst ? Math.cos(a) * v : (Math.random() - 0.5) * 2, vy: burst ? Math.sin(a) * v - 2 : 2 + Math.random() * 3,
      s: 5 + Math.random() * 7, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.25,
      c: colors[i % colors.length], life: burst ? 70 : 260,
    });
  }
  if (!drawing) { drawing = true; requestAnimationFrame(draw); }
}
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  bits = bits.filter((b) => b.life-- > 0 && b.y < canvas.height + 20);
  for (const b of bits) {
    b.x += b.vx; b.y += b.vy; b.vy += 0.05; b.vx *= 0.99; b.r += b.vr;
    ctx.save();
    ctx.globalAlpha = Math.min(1, b.life / 30);
    ctx.translate(b.x, b.y); ctx.rotate(b.r);
    ctx.fillStyle = b.c; ctx.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.62);
    ctx.restore();
  }
  if (bits.length) requestAnimationFrame(draw);
  else { drawing = false; ctx.clearRect(0, 0, canvas.width, canvas.height); }
}

/* ---------- Sound ---------- */

let ac = null;
let wantMusic = false; // what Aanya chose
let hushed = false; // paused for the mic or the video
let noteTimer = 0;
let noteAt = 0;
let songReady = false;
const song = new Audio();
song.loop = true;

const TUNE = [
  [261.6, 0.35], [261.6, 0.2], [293.7, 0.55], [261.6, 0.55], [349.2, 0.55], [329.6, 1],
  [261.6, 0.35], [261.6, 0.2], [293.7, 0.55], [261.6, 0.55], [392, 0.55], [349.2, 1],
  [261.6, 0.35], [261.6, 0.2], [523.3, 0.55], [440, 0.55], [349.2, 0.55], [329.6, 0.55], [293.7, 0.9],
  [466.2, 0.35], [466.2, 0.2], [440, 0.55], [349.2, 0.55], [392, 0.55], [349.2, 1.6],
];
function tone(freq, dur, vol, type = 'sine') {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(vol, ac.currentTime + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}
function thump(freq = 90, dur = 0.16, vol = 0.3) {
  if (!ac || ac.state !== 'running' || hushed) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const g = ac.createGain();
  filter.type = 'lowpass'; filter.frequency.value = freq * 12; g.gain.value = vol;
  src.buffer = buf; src.connect(filter).connect(g).connect(ac.destination); src.start();
}
function playNote() {
  const [f, d] = TUNE[noteAt++ % TUNE.length];
  tone(f * 2, d * 1.8, 0.07); tone(f, d * 1.4, 0.05, 'triangle');
  noteTimer = setTimeout(playNote, d * 950);
}
function syncMusic() {
  const on = wantMusic && !hushed;
  clearTimeout(noteTimer);
  if (songReady) on ? song.play().catch(() => {}) : song.pause();
  else if (on && ac) playNote();
  $('music').setAttribute('aria-pressed', String(wantMusic));
  $('music').setAttribute('aria-label', wantMusic ? 'Music band karo' : 'Music chalao');
}
const hush = (state) => { if (hushed !== state) { hushed = state; syncMusic(); } };
$('music').addEventListener('click', () => { wantMusic = !wantMusic; ac?.resume(); syncMusic(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { clearTimeout(noteTimer); song.pause(); } else if (ac) syncMusic();
});

/* ---------- Uploaded video and song ---------- */

const media = { video: null, song: null };
let videoUrl = '';
let videoState = 'none'; // none | loading | ready | failed

async function loadMedia() {
  let found;
  try { found = await retry(getManifest, 3); } catch { return; }
  if (found.video && (found.video.id !== media.video?.id || videoState === 'failed')) {
    media.video = found.video;
    loadVideo();
  }
  if (found.song && found.song.id !== media.song?.id) {
    media.song = found.song;
    download('song', found.song).then((url) => {
      clearTimeout(noteTimer);
      song.src = url; songReady = true; syncMusic();
    }).catch(() => {});
  }
  drawPages();
}
async function loadVideo() {
  videoState = 'loading';
  showScreen(0);
  const { id } = media.video;
  try {
    const url = await download('video', media.video, (p) => showScreen(p));
    if (media.video.id !== id) return;
    videoUrl = url; videoState = 'ready';
    $('player').src = url;
  } catch { videoState = 'failed'; }
  showScreen(1);
  if (current === 'video') enter.video();
}
function showScreen(progress) {
  const ready = videoState === 'ready';
  $('player').hidden = !ready;
  $('screen-wait').hidden = ready;
  $('screen-meter').style.transform = `scaleX(${progress})`;
  $('screen-meter').parentElement.hidden = videoState !== 'loading';
  $('screen-retry').hidden = videoState !== 'failed';
  $('screen-text').textContent = {
    none: 'Yahan tumhara video aayega. Setup page se upload karo.',
    loading: `Video aa raha hai, ${Math.round(progress * 100)}%`,
    failed: 'Video load nahi hua. Internet check karke dobara try karo.',
  }[videoState] ?? '';
}
$('screen-retry').addEventListener('click', loadVideo);
$('player').addEventListener('error', () => {
  if (!videoUrl) return;
  $('player').hidden = true; $('screen-wait').hidden = false; $('screen-retry').hidden = true;
  $('screen-text').textContent = 'Yeh phone is video ko play nahi kar paa raha. Aage badho, video alag se maang lena.';
});
$('player').addEventListener('ended', () => confetti(120));

/* ---------- Moving between pages ---------- */

let current = 'cover';
let furthest = 0;
let moving = false;
const collected = new Set();
const enter = {};
const leave = {};

const available = () => ORDER.filter((s) => s !== 'cover' && (s !== 'video' || media.video || preview));

function drawPages() {
  $('pages').replaceChildren(...available().map((s) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.disabled = !preview && ORDER.indexOf(s) > furthest;
    b.setAttribute('aria-label', TITLES[s]);
    if (s === current) b.setAttribute('aria-current', 'page');
    b.addEventListener('click', () => { if (!moving && s !== current) go(s); });
    return b;
  }));
  document.querySelector('[data-go="video"]').hidden = !media.video;
}

function go(name) {
  leave[current]?.();
  $(current).hidden = true;
  current = name;
  furthest = Math.max(furthest, ORDER.indexOf(name));
  $(name).hidden = false;
  document.body.dataset.stage = name;
  $('bar').hidden = name === 'cover';
  scrollTo(0, 0);
  drawPages();
  $(name).querySelector('h2')?.focus({ preventScroll: true });
  enter[name]?.();
}

const stampHtml = (key) => `<div class="stamp stamp-${key}"><b>${STAMPS[key][0]}</b><span>${STAMPS[key][1]}</span></div>`;

// Every finished page gets a rubber stamp before the next one opens.
async function done(name) {
  if (moving || current !== name) return;
  moving = true;
  collected.add(name);
  $('slam').innerHTML = stampHtml(name);
  $('slam').hidden = false;
  setTimeout(() => thump(), 170);
  await wait(1250);
  $('slam').hidden = true;
  moving = false;
  const list = available();
  const after = ORDER.slice(ORDER.indexOf(name) + 1).find((s) => list.includes(s));
  go(after);
}
document.querySelectorAll('[data-done]').forEach((b) => b.addEventListener('click', () => done(b.dataset.done)));
document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));

/* ---------- 1. Passcode ---------- */

const pin = $('pin');
const boxes = [...document.querySelectorAll('.pin span')];
const paintPin = () => boxes.forEach((b, i) => {
  b.classList.toggle('full', i < pin.value.length);
  b.classList.toggle('next', i === pin.value.length);
});
let opening = false;

async function unlock() {
  if (opening) return;
  if (pin.value !== PASSCODE) {
    $('pin-error').textContent = pin.value.length < 4 ? 'Poore 4 number daalo.' : 'Arre nahi, galat code hai! Dobara try karo.';
    $('book').classList.remove('shake'); void $('book').offsetWidth; $('book').classList.add('shake');
    pin.value = ''; paintPin(); pin.focus();
    return;
  }
  opening = true;
  pin.blur();
  // Phones only allow sound that starts from a tap, so both players start here.
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    ac.resume();
    song.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
    song.play().catch(() => {});
  } catch { ac = null; }
  wantMusic = true;
  syncMusic();
  loadMedia();
  $('book').classList.add('open');
  await wait(calm ? 100 : 1100);
  go('countdown');
}
pin.addEventListener('input', () => {
  pin.value = pin.value.replace(/\D/g, '').slice(0, 4);
  $('pin-error').textContent = '';
  paintPin();
  if (pin.value.length === 4) setTimeout(unlock, 180);
});
$('lock').addEventListener('submit', (e) => { e.preventDefault(); unlock(); });
paintPin();

/* ---------- 2. Countdown ---------- */

let countTimer = 0;
enter.countdown = () => {
  const early = !preview && Date.now() < OPEN_AT;
  const target = early ? OPEN_AT : Date.now() + 10000;
  let shown = null;
  $('count-title').textContent = early ? 'Bas thoda sa intezaar' : 'Ready ho, Aanya?';
  $('count-note').textContent = early
    ? 'Tumhara passport 26 December ko raat 12 baje activate hoga. Page khula rakho, ya 12 baje phir se scan karna.'
    : 'Surprise shuru hone wala hai.';
  const tick = () => {
    const left = Math.ceil((target - Date.now()) / 1000);
    if (left === shown) return;
    shown = left;
    if (left <= 0) {
      clearInterval(countTimer);
      confetti(140);
      loadMedia(); // picks up a video uploaded while this page was waiting
      done('countdown');
      return;
    }
    const big = left <= 10;
    $('count-big').hidden = !big;
    $('count-clock').hidden = big;
    if (big) {
      $('count-title').textContent = 'Ready ho, Aanya?';
      $('count-big').innerHTML = `<span>${left}</span>`;
    }
    const pad = (n) => String(Math.floor(n)).padStart(2, '0');
    $('cd-d').textContent = pad(left / 86400);
    $('cd-h').textContent = pad((left % 86400) / 3600);
    $('cd-m').textContent = pad((left % 3600) / 60);
    $('cd-s').textContent = pad(left % 60);
  };
  clearInterval(countTimer);
  countTimer = setInterval(tick, 150);
  tick();
};
leave.countdown = () => clearInterval(countTimer);

/* ---------- 3. Candles ---------- */

const wicks = $('wicks');
for (let i = 0; i < 5; i++) {
  wicks.insertAdjacentHTML('beforeend', `<button class="wick" type="button" aria-label="Candle ${i + 1} bujhao"><i class="flame"></i><i class="smoke"></i></button>`);
}
const candles = [...wicks.children];
const lit = () => candles.filter((c) => !c.classList.contains('out'));
let stopMic = () => {};

function snuff(candle) {
  if (!candle || candle.classList.contains('out')) return;
  candle.classList.add('out');
  $('candles').style.setProperty('--glow', lit().length / 5);
  if (lit().length) return;
  stopMic();
  $('candles').classList.add('bright');
  $('candle-title').textContent = 'Happy Birthday, Aanya!';
  $('candle-note').textContent = 'Wish ho gayi. Ab woh zaroor poori hogi.';
  $('blow-actions').hidden = true;
  $('blown-actions').hidden = false;
  confetti(170);
}
function relight() {
  stopMic();
  candles.forEach((c) => c.classList.remove('out'));
  $('candles').classList.remove('bright');
  $('candles').style.setProperty('--glow', 1);
  $('candle-title').textContent = 'Aankhein band karo, wish maango';
  $('candle-note').textContent = 'Phir phoonk maarke candles bujhao. Candle ko tap karke bhi bujha sakti ho.';
  $('blow-actions').hidden = false;
  $('blown-actions').hidden = true;
}
candles.forEach((c) => c.addEventListener('click', () => snuff(c)));
$('relight').addEventListener('click', relight);
$('blow').addEventListener('click', async () => {
  while (lit().length) { snuff(lit()[0]); await wait(170); }
});
$('mic').addEventListener('click', async () => {
  const button = $('mic');
  button.disabled = true;
  hush(true); // otherwise the music itself would blow the candles out
  let stream;
  try {
    // Noise suppression treats a breath as noise and removes it.
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch {
    button.disabled = false;
    hush(false);
    $('candle-note').textContent = 'Mic allow nahi hua, koi baat nahi. Candles par tap karke bujha do.';
    return;
  }
  const mic = new (window.AudioContext || window.webkitAudioContext)();
  mic.resume();
  const analyser = mic.createAnalyser();
  analyser.fftSize = 1024;
  mic.createMediaStreamSource(stream).connect(analyser);
  const wave = new Float32Array(analyser.fftSize);
  let strong = 0;
  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(wave);
    const level = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);
    strong = level > 0.09 ? strong + 1 : 0;
    if (strong >= 3) { strong = 1; snuff(lit()[0]); }
  }, 90);
  stopMic = () => {
    clearInterval(timer);
    stream.getTracks().forEach((t) => t.stop());
    mic.close();
    button.disabled = false;
    stopMic = () => {};
    hush(false);
  };
  if (current !== 'candles') return stopMic();
  $('candle-note').textContent = 'Ab phone ke paas aakar zor se phoonk maaro!';
});
leave.candles = () => stopMic();

/* ---------- 4. Photos ---------- */

PHOTOS.forEach(([file, w, h, text], i) => {
  const fig = document.createElement('figure');
  fig.className = w > h * 1.2 ? 'wide' : w > h ? 'square' : 'tall';
  if (i % 2) fig.classList.add('flip');
  fig.innerHTML = `<button type="button"><img src="/photos/${file}.jpg" width="${w}" height="${h}" loading="lazy" /></button><figcaption></figcaption>`;
  fig.querySelector('figcaption').textContent = text;
  fig.querySelector('img').alt = text;
  fig.querySelector('button').addEventListener('click', () => {
    $('lightbox-img').src = `/photos/${file}.jpg`;
    $('lightbox-img').alt = text;
    $('lightbox-cap').textContent = text;
    $('lightbox').showModal();
  });
  $('album').append(fig);
});
const seen = new IntersectionObserver((items) => items.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
}), { threshold: 0.18 });
document.querySelectorAll('.album figure').forEach((f) => seen.observe(f));
$('lightbox').addEventListener('click', (e) => { if (e.target.tagName !== 'IMG') $('lightbox').close(); });

/* ---------- 5. Video ---------- */

enter.video = () => {
  showScreen(videoState === 'loading' ? 0 : 1);
  if (videoState === 'failed') loadVideo();
  if (videoState !== 'ready') return;
  hush(true);
  $('player').play().catch(() => {});
};
$('player').addEventListener('play', () => hush(true));
leave.video = () => { $('player').pause(); hush(false); };

/* ---------- 6. Balloons ---------- */

const arena = $('arena');
const tints = ['#d8446d', '#f0a830', '#8c1f45', '#f28aa5', '#7fa650'];
let pops = 0;
let openCard = null;
$('pop-total').textContent = BALLOONS.length;

function buildBalloons() {
  pops = 0;
  $('popped').textContent = 0;
  arena.style.setProperty('--rise', arena.clientHeight + 40 + 'px');
  arena.replaceChildren(...BALLOONS.map((card, i) => {
    const lane = (i * 2) % 5;
    const time = 11 + ((lane * 3) % 5);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'balloon';
    b.setAttribute('aria-label', `Balloon ${i + 1} phodo`);
    b.style.cssText = `--x:${lane};--row:${Math.floor(i / 5)};--time:${time}s;--wait:-${(((lane * 0.37) % 1) * 0.5 + (i > 4 ? 0.5 : 0)) * time}s;--tint:${tints[i % 5]}`;
    b.innerHTML = '<svg viewBox="0 0 80 150" aria-hidden="true"><path class="string" d="M40 100c-8 14 8 24 0 48"/><path class="skin" d="M40 4c22 0 36 17 36 40 0 26-20 46-36 52C24 90 4 70 4 44 4 21 18 4 40 4zM34 102l6-8 6 8z"/><path class="shine" d="M20 40c0-12 6-20 14-23"/></svg>';
    const pop = () => {
      if (b.classList.contains('popped') || openCard) return;
      const r = b.getBoundingClientRect();
      b.classList.add('popped');
      b.disabled = true;
      confetti(26, r.left + r.width / 2, r.top + r.width / 2);
      thump(260, 0.12, 0.45);
      $('popped').textContent = ++pops;
      showCard(card);
    };
    // Balloons move, so react on touch rather than on release.
    b.addEventListener('pointerdown', pop);
    b.addEventListener('click', pop);
    return b;
  }));
}
function showCard(card) {
  openCard = card;
  arena.classList.add('paused');
  $('note-kind').textContent = card.wish ? 'Ek wish' : 'Ek sawaal';
  $('note-text').textContent = card.wish || card.ask;
  $('note-reply').textContent = '';
  $('note-ask').hidden = !card.ask;
  $('note-ok').hidden = Boolean(card.ask);
  $('no').style.transform = '';
  $('note-next').textContent = pops === BALLOONS.length ? 'Ho gaya, aage badho' : 'Agla balloon';
  // A short pause keeps the popping tap from pressing a button on the card.
  setTimeout(() => {
    $('note-wrap').hidden = false;
    (card.ask ? $('yes') : $('note-next')).focus({ preventScroll: true });
  }, 330);
}
$('yes').addEventListener('click', () => {
  $('note-reply').textContent = openCard.yes;
  $('note-ask').hidden = true;
  $('note-ok').hidden = false;
  $('note-next').focus({ preventScroll: true });
  confetti(60);
});
let dodges = 0;
const dodge = () => {
  dodges++;
  const x = (dodges % 2 ? 1 : -1) * (20 + Math.random() * 50);
  $('no').style.transform = `translate(${x}px, ${-10 - Math.random() * 60}px) rotate(${x / 6}deg)`;
  $('note-reply').textContent = "Hehe, 'No' option available nahi hai! Yes dabao.";
};
$('no').addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') dodge(); });
$('no').addEventListener('click', dodge);
$('note-next').addEventListener('click', () => {
  $('note-wrap').hidden = true;
  openCard = null;
  arena.classList.remove('paused');
  if (pops === BALLOONS.length) done('balloons');
});
enter.balloons = buildBalloons;
leave.balloons = () => { $('note-wrap').hidden = true; openCard = null; arena.classList.remove('paused'); };
addEventListener('resize', () => arena.style.setProperty('--rise', arena.clientHeight + 40 + 'px'));

/* ---------- 7. Wheel ---------- */

const slice = 360 / REWARDS.length;
const at = (deg, r) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
};
const fills = ['#d8446d', '#fff4ee', '#f0a830', '#8c1f45', '#fbd3cd', '#7fa650'];
const inks = ['#fff4ee', '#8c1f45', '#3a0d1e', '#fff4ee', '#8c1f45', '#1f2a10'];
$('disc').innerHTML = `<circle r="148" fill="#3a0d1e"/>${REWARDS.map(([label], i) => `
  <path d="M0 0L${at(i * slice, 140)}A140 140 0 0 1 ${at((i + 1) * slice, 140)}Z" fill="${fills[i]}"/>
  <text transform="rotate(${(i + 0.5) * slice}) translate(0 -92)" text-anchor="middle" fill="${inks[i]}">${label}</text>`).join('')}
  <circle r="20" fill="#3a0d1e"/><circle r="8" fill="#f0a830"/>`;
let turn = 0;
$('spin').addEventListener('click', async () => {
  const pick = Math.floor(Math.random() * REWARDS.length);
  const rest = (360 - (pick + 0.5) * slice + (Math.random() - 0.5) * slice * 0.6 + 360) % 360;
  turn += 360 * 5 + ((rest - (turn % 360) + 360) % 360);
  $('spin').disabled = true;
  $('coupon').hidden = true;
  $('disc').style.transform = `rotate(${turn}deg)`;
  await wait(calm ? 300 : 4300);
  $('coupon-text').textContent = REWARDS[pick][1];
  $('coupon').hidden = false;
  $('spin').disabled = false;
  $('spin').textContent = 'Ek baar aur';
  $('spin').className = 'btn line';
  $('wheel-next').hidden = false;
  if (current === 'wheel') confetti(90);
});

/* ---------- 8. Message ---------- */

enter.letter = () => {
  $('stamps').innerHTML = [...collected].map(stampHtml).join('');
  confetti(160);
};
$('hug').addEventListener('click', () => {
  $('hug-text').textContent = 'Sending you the warmest, tightest birthday hug ever! 🤗💖';
  confetti(180);
});

drawPages();
