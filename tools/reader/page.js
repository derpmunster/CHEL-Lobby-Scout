/* Runs inside assets/reader.html, not in the app. Finds text in a photo and reads it. Rebuild that file after a change.
   Answers { id, do: 'photo', url } with words and their places, and { id, do: 'cells', boxes } with the text in each box. */
(() => {
  const CHARS = ['', ...Array.from({ length: 79 }, (_, i) => String.fromCharCode(48 + i)), ...Array.from({ length: 15 }, (_, i) => String.fromCharCode(33 + i)), ' ', ' '];
  const MAX_PHOTO = 2200; // longest side of the picture that text is read from
  const FIND_SIZE = 1280; // longest side of the picture that text is looked for in
  const reply = (message) => {
    const text = JSON.stringify(message);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(text); else window.parent.postMessage(text, '*');
  };
  const unpack = async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  };
  let engine;
  let photo;
  const start = () => (engine ??= (async () => {
    const { env, InferenceSession } = window.ort;
    env.wasm.numThreads = 1;
    env.wasm.wasmBinary = await unpack(window.PACKED.wasm);
    const find = await InferenceSession.create(await unpack(window.PACKED.find));
    const read = await InferenceSession.create(await unpack(window.PACKED.read));
    window.PACKED = null;
    return { find, read };
  })());

  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /** Canvas pixels as the model wants them: blue, green, red planes, shifted and scaled. */
  const tensor = (c, mean, std) => {
    const { data } = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
    const n = c.width * c.height;
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) out[k * n + i] = (data[i * 4 + 2 - k] / 255 - mean[k]) / std[k];
    return new window.ort.Tensor('float32', out, [1, 3, c.height, c.width]);
  };

  async function loadPhoto(url) {
    const image = new Image();
    await new Promise((done, fail) => { image.onload = done; image.onerror = () => fail(new Error('unreadable image')); image.src = url; });
    return image;
  }
  /** Part of the photo, shrunk if it's very large. */
  function cut(image, { x, y, w, h }) {
    const scale = Math.min(1, MAX_PHOTO / Math.max(w, h));
    const c = canvas(Math.round(w * scale), Math.round(h * scale));
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(image, x, y, w, h, 0, 0, c.width, c.height);
    return c;
  }
  /** The part of the photo that holds the text, or null if that's nearly all of it. */
  function textArea(boxes, image) {
    const k = image.naturalWidth / photo.width;
    const reach = (b) => Math.max(b.w, b.h) / 2;
    const x0 = Math.max(0, Math.min(...boxes.map((b) => b.x - reach(b))) * k - image.naturalWidth * 0.02);
    const y0 = Math.max(0, Math.min(...boxes.map((b) => b.y - b.h)) * k - image.naturalHeight * 0.02);
    const x1 = Math.min(image.naturalWidth, Math.max(...boxes.map((b) => b.x + reach(b))) * k + image.naturalWidth * 0.02);
    const y1 = Math.min(image.naturalHeight, Math.max(...boxes.map((b) => b.y + b.h)) * k + image.naturalHeight * 0.02);
    return Math.max(x1 - x0, y1 - y0) < 0.85 * Math.max(image.naturalWidth, image.naturalHeight) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
  }

  /** Boxes around pieces of text: centre, size and tilt, in photo pixels. */
  async function findText({ find }) {
    const scale = FIND_SIZE / Math.max(photo.width, photo.height);
    const w = Math.max(32, Math.round((photo.width * scale) / 32) * 32);
    const h = Math.max(32, Math.round((photo.height * scale) / 32) * 32);
    const small = canvas(w, h);
    const g = small.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.drawImage(photo, 0, 0, w, h);
    const result = await find.run({ [find.inputNames[0]]: tensor(small, [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]) });
    const map = result[find.outputNames[0]].data;
    const seen = new Uint8Array(w * h);
    const boxes = [];
    for (let s = 0; s < w * h; s++) {
      if (seen[s] || map[s] < 0.3) continue;
      const px = [];
      const queue = [s];
      seen[s] = 1;
      let sum = 0;
      while (queue.length) {
        const i = queue.pop();
        px.push(i);
        sum += map[i];
        const x = i % w;
        for (const [j, ok] of [[i - 1, x > 0], [i + 1, x < w - 1], [i - w, i >= w], [i + w, i < w * (h - 1)]]) {
          if (ok && !seen[j] && map[j] >= 0.3) { seen[j] = 1; queue.push(j); }
        }
      }
      if (px.length < 12 || sum / px.length < 0.5) continue;
      let mx = 0, my = 0;
      for (const i of px) { mx += i % w; my += (i / w) | 0; }
      mx /= px.length; my /= px.length;
      let xx = 0, yy = 0, xy = 0;
      for (const i of px) { const dx = (i % w) - mx, dy = ((i / w) | 0) - my; xx += dx * dx; yy += dy * dy; xy += dx * dy; }
      const tilt = xx > yy * 4 ? Math.atan2(2 * xy, xx - yy) / 2 : null;
      boxes.push({ px, tilt });
    }
    const tilts = boxes.filter((b) => b.tilt !== null).map((b) => b.tilt).sort((a, b) => a - b);
    const usual = tilts.length ? tilts[tilts.length >> 1] : 0;
    const kx = photo.width / w, ky = photo.height / h;
    return boxes.map(({ px, tilt }) => {
      const angle = tilt === null || Math.abs(tilt - usual) > 0.15 ? usual : tilt;
      const cos = Math.cos(angle), sin = Math.sin(angle);
      let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
      for (const i of px) {
        const x = i % w, y = (i / w) | 0, a = x * cos + y * sin, b = y * cos - x * sin;
        if (a < a0) a0 = a; if (a > a1) a1 = a; if (b < b0) b0 = b; if (b > b1) b1 = b;
      }
      // The model marks the core of each word, so grow the box back to its edges.
      const bw = a1 - a0 + 1, bh = b1 - b0 + 1, grow = (px.length * 1.7) / (2 * (bw + bh));
      const a = (a0 + a1 + 1) / 2, b = (b0 + b1 + 1) / 2;
      return { x: (a * cos - b * sin) * kx, y: (a * sin + b * cos) * ky, w: (bw + 2 * grow) * kx, h: (bh + 2 * grow) * ky, angle };
    });
  }

  async function readBox({ read }, box) {
    const H = 48;
    const w = Math.max(24, Math.min(1400, Math.round((H * box.w) / box.h)));
    const c = canvas(Math.max(w, 96), H);
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingQuality = 'high';
    g.save();
    g.translate(w / 2, H / 2);
    g.scale(w / box.w, H / box.h);
    g.rotate(-box.angle);
    g.drawImage(photo, -box.x, -box.y);
    g.restore();
    // The model expects some width, so the last column is stretched beside short words.
    if (c.width > w) g.drawImage(c, w - 1, 0, 1, H, w, 0, c.width - w, H);
    const result = await read.run({ [read.inputNames[0]]: tensor(c, [0.5, 0.5, 0.5], [0.5, 0.5, 0.5]) });
    const { data, dims } = result[read.outputNames[0]];
    const [, steps, classes] = dims;
    let text = '', last = 0;
    for (let t = 0; t < steps; t++) {
      let best = 0, p = -1;
      for (let k = 0; k < classes; k++) { const v = data[t * classes + k]; if (v > p) { p = v; best = k; } }
      if (best && best !== last) text += CHARS[best];
      last = best;
    }
    return text.trim();
  }

  const jobs = {
    async photo({ id, url }) {
      const e = await start();
      const image = await loadPhoto(url);
      photo = cut(image, { x: 0, y: 0, w: image.naturalWidth, h: image.naturalHeight });
      let boxes = await findText(e);
      const area = boxes.length ? textArea(boxes, image) : null;
      if (area) { photo = cut(image, area); boxes = await findText(e); }
      const words = [];
      for (const [i, box] of boxes.entries()) {
        const text = await readBox(e, box);
        if (text) words.push({ ...box, text });
        if (i % 8 === 0) reply({ id, progress: (i + 1) / boxes.length });
      }
      return { width: photo.width, height: photo.height, words };
    },
    async cells({ boxes }) {
      const e = await start();
      const out = [];
      for (const box of boxes) out.push(await readBox(e, box));
      return out;
    },
  };
  let line = Promise.resolve();
  window.readerJob = (message) => {
    line = line.then(() => jobs[message.do](message)).then((value) => reply({ id: message.id, value }), (error) => reply({ id: message.id, error: String(error && error.message || error) }));
  };
  window.addEventListener('message', (event) => { if (event.source === window.parent && typeof event.data === 'string' && event.data.startsWith('{"reader"')) window.readerJob(JSON.parse(event.data).reader); });
  start().then(() => reply({ ready: true }), (error) => reply({ ready: false, error: String(error && error.message || error) }));
})();
