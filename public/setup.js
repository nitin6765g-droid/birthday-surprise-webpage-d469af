import { CHUNK, getManifest, pool, retry } from '/media.js';

const $ = (id) => document.getElementById(id);
const MAX = { video: 200, song: 25 }; // MB
let password = '';

const mb = (bytes) => (bytes / 1048576).toFixed(1) + ' MB';

async function api(method, path, body) {
  const res = await fetch('/api/media/' + path, {
    method,
    body,
    headers: {
      // Header values must be plain ASCII, and a password may not be.
      'x-maker-password': encodeURIComponent(password),
      // File pieces have no type of their own, and without one the server reads them as text.
      'content-type': 'application/octet-stream',
    },
  });
  if (res.ok) return res.json();
  const err = new Error('http ' + res.status);
  err.status = res.status;
  err.fatal = res.status === 401 || res.status === 413;
  throw err;
}

/* QR */
function drawQr(url) {
  const qr = window.qrcode(0, 'M');
  qr.addData(url);
  qr.make();
  const count = qr.getModuleCount();
  const cell = 24;
  const pad = 4;
  const canvas = $('qr');
  canvas.width = canvas.height = (count + pad * 2) * cell;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#5a1230';
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) if (qr.isDark(r, c)) ctx.fillRect((c + pad) * cell, (r + pad) * cell, cell, cell);
  }
  $('qr-link').textContent = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
}
$('qr-save').addEventListener('click', () => {
  const a = document.createElement('a');
  a.download = 'aanya-birthday-qr.png';
  a.href = $('qr').toDataURL('image/png');
  a.click();
});

/* Uploads */
const slots = Object.fromEntries([...document.querySelectorAll('.slot')].map((el) => [el.dataset.kind, el]));
const part = (kind, sel) => slots[kind].querySelector(sel);

async function refresh() {
  const found = await retry(getManifest);
  for (const kind of ['video', 'song']) {
    const meta = found[kind];
    part(kind, '.state').textContent = meta
      ? `Lag gaya: ${meta.name} (${mb(meta.size)})`
      : kind === 'video'
        ? 'Abhi koi video nahi hai. Jab tak nahi lagaoge, Aanya ko photos ke baad seedha game dikhega.'
        : 'Abhi Happy Birthday ki dhun bajti hai. Apna gaana lagaoge to woh bajega.';
    part(kind, '.remove').hidden = !meta;
    part(kind, 'label.btn').textContent = (meta ? 'Badlo' : kind === 'video' ? 'Video chuno' : 'Gaana chuno');
  }
  return found;
}

// iPhones record in HEVC, which many Android phones cannot play in a browser.
async function isHevc(file) {
  const look = async (blob) => new TextDecoder('latin1').decode(await blob.arrayBuffer());
  const text = (await look(file.slice(0, 2e6))) + (await look(file.slice(-4e6)));
  return /hvc1|hev1/.test(text);
}

async function upload(kind, file) {
  const bad = part(kind, '.bad');
  const meter = part(kind, '.meter');
  const bar = part(kind, '.meter i');
  bad.textContent = '';
  if (file.size > MAX[kind] * 1048576) {
    bad.textContent = `File ${mb(file.size)} ki hai. ${MAX[kind]} MB se chhoti file chahiye, thodi kam quality mein export karke try karo.`;
    return;
  }
  slots[kind].classList.add('busy');
  meter.hidden = false;
  bar.style.transform = 'scaleX(0)';
  try {
    const id = crypto.randomUUID();
    const chunks = Math.ceil(file.size / CHUNK);
    let sent = 0;
    part(kind, '.state').textContent = 'Upload ho raha hai, page band mat karna. 0%';
    await pool(chunks, async (n) => {
      await retry(() => api('PUT', `${kind}/${id}/${n}`, file.slice(n * CHUNK, (n + 1) * CHUNK)));
      sent++;
      bar.style.transform = `scaleX(${sent / chunks})`;
      part(kind, '.state').textContent = `Upload ho raha hai, page band mat karna. ${Math.round((sent / chunks) * 100)}%`;
    });
    await retry(() => api('POST', `${kind}/${id}`, JSON.stringify({ chunks, size: file.size, type: file.type, name: file.name })));
    await refresh();
    if (kind === 'video' && (await isHevc(file))) {
      bad.textContent = 'Dhyan do: yeh video HEVC format mein hai aur kuch Android phones par nahi chalega. H.264 (MP4) mein export karke dobara lagana behtar rahega.';
    }
  } catch (err) {
    await refresh().catch(() => {});
    bad.textContent = err.status === 401
      ? 'Password galat hai. Page refresh karke dobara daalo.'
      : 'Upload poora nahi hua. Internet check karke dobara try karo.';
  }
  meter.hidden = true;
  slots[kind].classList.remove('busy');
}

for (const kind of Object.keys(slots)) {
  part(kind, 'input').addEventListener('change', (e) => {
    const [file] = e.target.files;
    e.target.value = '';
    if (file) upload(kind, file);
  });
  part(kind, '.remove').addEventListener('click', async () => {
    if (!confirm(kind === 'video' ? 'Video hata dein?' : 'Gaana hata dein?')) return;
    part(kind, '.bad').textContent = '';
    try { await api('DELETE', kind); await refresh(); } catch { part(kind, '.bad').textContent = 'Hata nahi paaye. Dobara try karo.'; }
  });
}

$('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  password = $('password').value;
  $('login-error').textContent = '';
  try {
    await api('POST', 'login');
    await refresh();
    $('login').hidden = true;
    $('uploads').hidden = false;
  } catch (err) {
    $('login-error').textContent = err.status === 401 ? 'Password galat hai. Dobara try karo.' : 'Abhi connect nahi ho paaya. Thodi der mein try karo.';
  }
});

getManifest().then((m) => drawQr((m.siteUrl || location.origin) + '/'), () => drawQr(location.origin + '/'));
