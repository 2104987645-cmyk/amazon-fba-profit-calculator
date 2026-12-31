/* Local background repair. Only masked pixels are written, including at image edges. */
'use strict';

function colorDistance(rgba, i, j) {
  const a = i * 4, b = j * 4;
  return Math.abs(rgba[a] - rgba[b]) + Math.abs(rgba[a + 1] - rgba[b + 1]) +
    Math.abs(rgba[a + 2] - rgba[b + 2]) + Math.abs(rgba[a + 3] - rgba[b + 3]);
}

// Measure variation in known background alone. One hard edge should not
// switch a mostly smooth product background to texture synthesis.
function isTextured(w, h, src, mask) {
  let sum = 0, count = 0, varied = 0;
  function sample(i, j) {
    if (mask[j]) return;
    const d = colorDistance(src, i, j);
    sum += d;
    count++;
    if (d > 24) varied++;
  }
  for (let i = 0; i < mask.length; i++) {
    if (mask[i]) continue;
    const x = i % w, y = (i / w) | 0;
    if (!(x && mask[i - 1] || x + 1 < w && mask[i + 1] ||
          y && mask[i - w] || y + 1 < h && mask[i + w])) continue;
    if (x) sample(i, i - 1);
    if (x + 1 < w) sample(i, i + 1);
    if (y) sample(i, i - w);
    if (y + 1 < h) sample(i, i + w);
  }
  return count > 0 && sum > count * 9 && varied > count * .06;
}

function smoothFill(w, h, src, mask, out, marked) {
  // Interpolate across each contiguous gap in four directions. Favor short
  // paths with similar endpoint colors, and use one-sided samples only
  // where the mask touches a corner and no full path is available.
  const values = new Float32Array(src.length), weight = new Float32Array(mask.length);
  const slope = new Float32Array(4);
  function scan(start, step, length) {
    let k = 0;
    while (k < length) {
      if (!mask[start + k * step]) { k++; continue; }
      const first = k;
      while (k < length && mask[start + k * step]) k++;
      if (!first && k === length) continue;
      const paired = first > 0 && k < length;
      const a = start + (first > 0 ? first - 1 : k) * step;
      const b = k < length ? start + k * step : a;
      const span = k - first + 1;
      const contrast = colorDistance(src, a, b) / 48;
      const confidence = 1 / (span * (1 + contrast ** 4));
      if (!paired) {
        // Continue a stable color ramp into a corner. With too few samples,
        // a hard edge or noisy input, fall back to the nearest known color.
        slope.fill(0);
        const dir = first ? -step : step;
        let depth = 0;
        const limit = Math.min(8, first ? first - 1 : length - k - 1);
        while (depth < limit && !mask[a + (depth + 1) * dir]) depth++;
        if (depth >= 4) {
          for (let c = 0; c < 3; c++) {
            const edge = src[a * 4 + c];
            const rate = (edge - src[(a + depth * dir) * 4 + c]) / depth;
            if (Math.abs(rate) > 3) continue;
            let stable = true;
            for (let d = 1; d < depth; d++) {
              if (Math.abs(src[(a + d * dir) * 4 + c] - edge + d * rate) > 1) {
                stable = false;
                break;
              }
            }
            if (stable) slope[c] = rate;
          }
        }
      }
      for (let t = first; t < k; t++) {
        const i = start + t * step, offset = i * 4;
        if (!paired && weight[i] > 0) continue;
        if (paired && weight[i] < 0) {
          weight[i] = 0;
          values.fill(0, offset, offset + 4);
        }
        const mix = (t - first + 1) / span;
        const distance = first ? t - first + 1 : k - t;
        const amount = paired ? confidence : 1 / distance;
        weight[i] += paired ? amount : -amount;
        for (let c = 0; c < 4; c++) {
          const color = paired ? src[a * 4 + c] * (1 - mix) + src[b * 4 + c] * mix :
            src[a * 4 + c] + Math.max(-32, Math.min(32, distance * slope[c]));
          values[offset + c] += amount * color;
        }
      }
    }
  }
  for (let y = 0; y < h; y++) scan(y * w, 1, w);
  for (let x = 0; x < w; x++) {
    scan(x, w, h);
    scan(x, w + 1, Math.min(w - x, h));
    scan(x, w - 1, Math.min(x + 1, h));
  }
  for (let y = 1; y < h; y++) {
    scan(y * w, w + 1, Math.min(w, h - y));
    scan(y * w + w - 1, w - 1, Math.min(w, h - y));
  }
  // Disconnected selections can mask a whole scan line in every direction.
  // Initialize such pixels from known neighbors using a boundary-first pass.
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) {
      for (let c = 0; c < 4; c++) values[i * 4 + c] = src[i * 4 + c];
    } else if (weight[i]) {
      for (let c = 0; c < 4; c++) values[i * 4 + c] /= Math.abs(weight[i]);
    }
  }
  for (const i of marked) {
    if (weight[i]) continue;
    const x = i % w;
    const j = x && (!mask[i - 1] || weight[i - 1]) ? i - 1 :
      x + 1 < w && (!mask[i + 1] || weight[i + 1]) ? i + 1 :
      i >= w && (!mask[i - w] || weight[i - w]) ? i - w : i + w;
    for (let c = 0; c < 4; c++) values[i * 4 + c] = values[j * 4 + c];
    weight[i] = 1;
  }
  self.postMessage({progress: 40});
  // A few relaxation passes remove seams between neighboring scan lines.
  // Keep the initial prediction across strong edges to avoid color bleeding.
  const steps = 12;
  for (let pass = 0; pass < steps; pass++) {
    let maxDelta = 0;
    for (const i of marked) {
      const x = i % w, t = i * 4;
      const a = x ? t - 4 : t, b = x + 1 < w ? t + 4 : t;
      const u = i >= w ? t - 4 * w : t, d = i + w < mask.length ? t + 4 * w : t;
      for (let c = 0; c < 4; c++) {
        const avg = (values[a + c] + values[b + c] + values[u + c] + values[d + c]) * .25;
        const delta = avg - values[t + c];
        if (Math.abs(delta) > 18) continue;
        values[t + c] = avg;
        maxDelta = Math.max(maxDelta, Math.abs(delta));
      }
    }
    if (maxDelta < .08) break;
    if (pass % 4 === 3) self.postMessage({progress: 40 + 4 * (pass + 1)});
  }
  for (const i of marked) for (let c = 0; c < 4; c++) out[i * 4 + c] = values[i * 4 + c];
}

// Only source patches entirely outside the mask are eligible. The integral
// mask makes a rectangle test constant-time even for fine brush strokes.
function textureFill(w, h, src, mask, out, marked) {
  const r = 3, side = 2 * r + 1;
  if (w < side || h < side) return false;
  const stride = w + 1, integral = new Int32Array(stride * (h + 1));
  const valid = new Uint8Array(mask.length), pool = new Int32Array(mask.length);
  let count = 0;
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += mask[y * w + x] ? 1 : 0;
      const j = (y + 1) * stride + x + 1;
      integral[j] = integral[j - stride] + row;
      if (y < 2 * r || x < 2 * r) continue;
      if (integral[j] - integral[j - side] - integral[j - stride * side] + integral[j - stride * side - side]) continue;
      const p = (y - r) * w + x - r;
      valid[p] = 1;
      pool[count++] = p;
    }
  }
  if (!count) return false;
  const unknown = Uint8Array.from(mask), shift = new Int32Array(mask.length);
  const overlap = new Int32Array(side * side), holes = new Int32Array(side * side);
  let seed = 1234567, nextProgress = 0;
  for (let k = 0; k < marked.length; k++) {
    if (k >= nextProgress) {
      self.postMessage({progress: 12 + Math.floor(k * 80 / marked.length)});
      nextProgress = k + Math.ceil(marked.length / 16);
    }
    const i = marked[k];
    if (!unknown[i]) continue;
    const x = i % w, y = (i / w) | 0;
    let samples = 0, missing = 0, best = -1, score = Infinity;
    for (let yy = Math.max(0, y - r); yy <= Math.min(h - 1, y + r); yy++) {
      for (let xx = Math.max(0, x - r); xx <= Math.min(w - 1, x + r); xx++) {
        const j = yy * w + xx;
        if (unknown[j]) holes[missing++] = j;
        else overlap[samples++] = j;
      }
    }
    function evaluate(p) {
      if (!valid[p]) return;
      const dx = p % w - x, dy = ((p / w) | 0) - y;
      let error = (dx * dx + dy * dy) * .00008 * samples;
      const delta = (p - i) * 4;
      for (let j = 0; j < samples; j++) {
        const a = overlap[j] * 4, b = a + delta;
        for (let c = 0; c < 4; c++) {
          const d = out[a + c] - src[b + c];
          error += d * d;
        }
        if (error >= score) return;
      }
      if (error < score) { score = error; best = p; }
    }
    // Propagate matching offsets from adjacent patches before random search.
    // Axial candidates help continue lines and repeating patterns.
    let previous = 0;
    for (let j = 0; j < samples; j++) {
      const delta = shift[overlap[j]];
      if (delta && delta !== previous) { evaluate(i + delta); previous = delta; }
    }
    for (let d = r + 1; d <= 36; d++) {
      if (x >= d) evaluate(i - d);
      if (x + d < w) evaluate(i + d);
      evaluate(i - d * w);
      evaluate(i + d * w);
    }
    for (let j = 0; j < 32; j++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      evaluate(pool[Math.floor(seed * count / 4294967296)]);
    }
    const center = best;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) evaluate(center + dy * w + dx);
    const delta = best - i;
    for (let j = 0; j < missing; j++) {
      const t = holes[j];
      for (let c = 0; c < 4; c++) out[t * 4 + c] = src[(t + delta) * 4 + c];
      shift[t] = delta;
      unknown[t] = 0;
    }
  }
  return true;
}

function fillOrder(w, mask, size) {
  const order = new Int32Array(size), queued = new Uint8Array(mask.length);
  let tail = 0;
  function enqueue(i) {
    if (mask[i] && !queued[i]) {
      queued[i] = 1;
      order[tail++] = i;
    }
  }
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const x = i % w;
    if (x && !mask[i - 1] || x + 1 < w && !mask[i + 1] ||
        i >= w && !mask[i - w] || i + w < mask.length && !mask[i + w]) enqueue(i);
  }
  for (let k = 0; k < tail; k++) {
    const i = order[k], x = i % w;
    if (x) enqueue(i - 1);
    if (x + 1 < w) enqueue(i + 1);
    if (i >= w) enqueue(i - w);
    if (i + w < mask.length) enqueue(i + w);
  }
  return order;
}

self.onmessage = ({data}) => {
  try {
    const {width:w, height:h, mode} = data;
    const src = new Uint8ClampedArray(data.pixels), mask = new Uint8Array(data.mask);
    const n = w * h;
    if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 ||
        n > 1048576 || mask.length !== n || src.length !== n * 4) throw Error('补绘区域尺寸无效。');
    let size = 0;
    for (const v of mask) if (v) size++;
    if (!size) throw Error('没有选中区域。');
    if (size > n * .85) throw Error('选区过大，请分几次处理。');
    const out = new Uint8ClampedArray(src);
    const marked = fillOrder(w, mask, size);
    let texture = mode === 'texture' || mode === 'auto' && isTextured(w, h, src, mask);
    self.postMessage({progress: 8, method: texture ? '纹理补绘' : '平滑补绘'});
    if (texture) texture = textureFill(w, h, src, mask, out, marked);
    if (!texture) smoothFill(w, h, src, mask, out, marked);
    self.postMessage({progress: 100, pixels: out.buffer, method: texture ? '纹理补绘' : '平滑补绘'}, [out.buffer]);
  } catch (error) {
    self.postMessage({error: error.message || '补绘失败'});
  }
};
