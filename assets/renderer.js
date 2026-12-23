function vector(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(a) {
  const l = Math.hypot(...a) || 1;
  return a.map(v => v / l);
}
let eye, right, up, forward, focal;
function updateCamera() {
  const cp = Math.cos(camera.pitch),
    sp = Math.sin(camera.pitch),
    dist = (scale * 1.3) / camera.zoom;
  eye = [
    camera.target[0] + Math.sin(camera.yaw) * cp * dist,
    camera.target[1] + sp * dist,
    camera.target[2] + Math.cos(camera.yaw) * cp * dist
  ];
  forward = norm(vector(camera.target, eye));
  right = norm(cross(forward, [0, 1, 0]));
  up = cross(right, forward);
  focal = Math.min(W * 0.85, Math.max(130, H - 110) * 1.2);
  keyLabels = [];
  minorLabels = [];
  labelIndex = 0;
}
// 手機寬度（< 600px）：標籤縮小。重疊避讓見 placeLabel()。
let keyLabels = [],
  minorLabels = [];
function labelSize(size) {
  return W >= 600 ? size : Math.max(9, Math.round(size * Math.max(0.78, W / 600)));
}
function labelBox(text, x, y, font, size, align) {
  ctx.font = font;
  const w = ctx.measureText(text)?.width ?? text.length * size;
  return { l: align === 'center' ? x - w / 2 : x, r: align === 'center' ? x + w / 2 : x + w, t: y - size, b: y + 2 };
}
const overlaps = (box, list) =>
  list.some(o => box.l < o.r + 2 && box.r > o.l - 2 && box.t < o.b + 1 && box.b > o.t - 1);
// 取景中心高度只隨畫布尺寸與量測到的版面改變：快取起來，project() 熱路徑不必每個頂點重算 sceneBounds()。
let centerCache = { W: -1, H: -1, insets: undefined, y: 0 };
function sceneCenterY() {
  if (centerCache.W !== W || centerCache.H !== H || centerCache.insets !== sceneInsets) {
    const bounds = sceneBounds();
    centerCache = { W, H, insets: sceneInsets, y: (bounds.top + bounds.bottom) / 2 };
  }
  return centerCache.y;
}
function project(a) {
  const d = vector(a, eye),
    depth = dot(d, forward),
    p =
      depth < scale * 0.015
        ? null
        : {
            x: W / 2 + (dot(d, right) * focal) / depth,
            y: sceneCenterY() - (dot(d, up) * focal) / depth,
            d: depth
          };
  if (projectRecorder) projectRecorder(a, p);
  return p;
}
// 多邊形對鏡頭近平面裁切（Sutherland–Hodgman）：貼近地板放大時，跨過鏡頭的面只切掉後方部分，不整片消失。
function clipNear(points) {
  const near = scale * 0.0151,
    ds = points.map(a => dot(vector(a, eye), forward) - near);
  if (ds.every(d => d >= 0)) return points;
  const out = [];
  points.forEach((a, i) => {
    const j = (i + 1) % points.length,
      b = points[j];
    if (ds[i] >= 0) out.push(a);
    if (ds[i] >= 0 !== ds[j] >= 0) {
      const k = ds[i] / (ds[i] - ds[j]);
      out.push(a.map((v, n) => v + (b[n] - v) * k));
    }
  });
  return out;
}
function nice(n) {
  const power = 10 ** Math.floor(Math.log10(Math.max(n, 1e-8))),
    f = n / power;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * power;
}

let primitives = [];
function polygon(points, fill, stroke) {
  const clipped = clipNear(points);
  if (clipped.length < 3) return;
  const pts = clipped.map(project);
  if (pts.some(a => !a)) return;
  // 描邊和填色同色只是為了蓋住相鄰面的縫：改成把頂點往外推半個像素，只填一次，比再描一次邊快。
  if (stroke && stroke === fill) {
    const cx = pts.reduce((s, a) => s + a.x, 0) / pts.length,
      cy = pts.reduce((s, a) => s + a.y, 0) / pts.length;
    for (const a of pts) {
      const r = Math.hypot(a.x - cx, a.y - cy) || 1;
      a.x += ((a.x - cx) / r) * 0.5;
      a.y += ((a.y - cy) / r) * 0.5;
    }
    stroke = null;
  }
  primitives.push({
    depth: pts.reduce((s, a) => s + a.d, 0) / pts.length,
    paint: () => {
      ctx.beginPath();
      pts.forEach((a, i) => (i ? ctx.lineTo(a.x, a.y) : ctx.moveTo(a.x, a.y)));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }
  });
}
function segment(a, b, color, width = 1, dashed = false) {
  const A = project(a),
    B = project(b);
  if (!A || !B) return;
  // 曲線、光線等主要線條（1.3 px 以上、不透明）在淺色背景上太淡時稍微加深；輔助細線維持原色。
  if (width >= 1.3 && color.length === 7) color = readable(color, 2.4);
  primitives.push({
    depth: (A.d + B.d) / 2 - 0.0001 * scale,
    paint: () => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dashed ? [5, 5] : []);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });
}
// 標籤文字顏色：和淺色描邊對比不到 4.5:1 時，保留色相逐步加深；線條與物體的顏色不受影響。
const readableCache = new Map();
function readable(color, target = 4.5) {
  const key = color + target;
  if (readableCache.has(key)) return readableCache.get(key);
  const hex = /^#([0-9a-f]{6})(?:[0-9a-f]{2})?$/i.exec(color);
  let result = color;
  if (hex) {
    const linear = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
      luminance = rgb =>
        rgb.reduce((sum, v, i) => sum + [0.2126, 0.7152, 0.0722][i] * linear(Math.min(255, v) / 255), 0),
      halo = luminance([229, 241, 239]);
    let rgb = [0, 2, 4].map(i => parseInt(hex[1].slice(i, i + 2), 16));
    while ((halo + 0.05) / (luminance(rgb) + 0.05) < target) rgb = rgb.map(v => v * 0.96);
    result = `rgb(${rgb.map(Math.round).join()})`;
  }
  readableCache.set(key, result);
  return result;
}
// 依序嘗試的位移（列數、半個字寬的倍數），離原位置近的優先。
const labelOffsets = [];
for (let row = -7; row <= 7; row++)
  for (let shift = -3; shift <= 3; shift++) labelOffsets.push([row, shift, Math.abs(row) + Math.abs(shift) * 1.7]);
labelOffsets.sort((a, b) => a[2] - b[2]);
let labelMemory = [],
  labelIndex = 0;
// 找一個不壓到其他標籤、按鈕與讀數的位置；全部放不下時回到原位。上一張畫面用過的位移優先，播放時標籤不會跳來跳去。
function placeLabel(text, x, y, font, px, align, lines = 1) {
  const index = labelIndex++,
    base = labelBox(text, x, y, font, px, align),
    width = base.r - base.l,
    extra = (lines - 1) * (px + 3),
    onScreen = x >= 0 && x <= W && y >= 0 && y <= H && !overlaps({ l: x, r: x, t: y, b: y }, sceneObstacles),
    at = ([row, shift]) => {
      let dx = (shift * width) / 2;
      const dy = row * (px + 3);
      if (onScreen) dx += Math.max(0, 3 - base.l - dx) - Math.max(0, base.r + dx - (W - 3));
      const box = { l: base.l + dx, r: base.r + dx, t: base.t + dy - extra, b: base.b + dy };
      return { x: x + dx, y: y + dy, box };
    },
    free = ({ box }) =>
      !overlaps(box, keyLabels) &&
      !overlaps(box, minorLabels) &&
      !(onScreen && (overlaps(box, sceneObstacles) || box.t < 0 || box.b > H));
  const first = at(labelOffsets[0]);
  if (free(first)) {
    labelMemory[index] = null;
    return first;
  }
  for (const offset of labelMemory[index] ? [labelMemory[index], ...labelOffsets] : labelOffsets) {
    const spot = at(offset);
    if (!free(spot)) continue;
    labelMemory[index] = offset;
    return spot;
  }
  return { ...first, crowded: true };
}
// 比畫布還寬的文字（手機）在最接近中間的分隔處折成兩行。
function wrapLabel(text, font) {
  ctx.font = font;
  const width = ctx.measureText(text)?.width ?? 0;
  if (width <= W - 12) return [text];
  const middle = text.length / 2,
    breaks = [...text.matchAll(/[\s，；：／·＝=]/g)].map(m => m.index + 1);
  if (!breaks.length) return [text];
  const at = breaks.reduce((best, i) => (Math.abs(i - middle) < Math.abs(best - middle) ? i : best));
  return [text.slice(0, at).trim(), text.slice(at).trim()];
}
function label(pos, text, color = '#355461', size = 11, minor = false) {
  const a = project(pos);
  if (!a || text === '') return;
  const px = labelSize(size),
    font = `600 ${px}px system-ui`,
    lines = wrapLabel(String(text), font),
    widest = lines.length > 1 && lines[1].length > lines[0].length ? lines[1] : lines[0];
  primitives.push({
    // 標籤一律在物體之後畫，不會被較近的物體遮住；彼此之間仍由遠到近。
    depth: a.d * 1e-9,
    paint: () => {
      const { x, y, box, crowded } = placeLabel(widest, a.x, a.y - 6, font, px, 'center', lines.length);
      if (minor && crowded) return;
      // 'fixed'：只能待在原位，擠不下就省略（表格列的數值移走會對錯列）。
      if (minor === 'fixed' && Math.hypot(x - a.x, y - (a.y - 6)) > px * 0.6) return;
      (minor ? minorLabels : keyLabels).push(box);
      // 移得較遠時畫細引線回到原錨點。
      const nearX = Math.max(box.l, Math.min(box.r, a.x)),
        nearY = y < a.y ? box.b + 1 : box.t - 1;
      if (Math.hypot(nearX - a.x, nearY - (a.y - 4)) > px * 1.5) {
        ctx.strokeStyle = '#5a6f7580';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - 4);
        ctx.lineTo(nearX, nearY);
        ctx.stroke();
      }
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.fillStyle = readable(color);
      ctx.strokeStyle = '#e5f1efe0';
      ctx.lineWidth = 3;
      lines.forEach((line, i) => {
        const lineY = y - (lines.length - 1 - i) * (px + 3);
        ctx.strokeText(line, x, lineY);
        ctx.fillText(line, x, lineY);
      });
    }
  });
}
const sphereLight = norm([-0.4, 0.9, 0.5]);
// 畫面上半徑不到 16 px 的球只畫一個有明暗的圓：完整的球要約 80 個面，幾百顆小球就會讓畫面卡頓，肉眼卻看不出差別。
const SMALL_SPHERE = 16;
function smallSphere(p, depth, r, rgb) {
  const shade = k => `rgb(${rgb.map(v => Math.round(v * k)).join()})`;
  // 亮點位置：光源方向換到鏡頭座標；光在球背面時沒有亮點。
  const facing = Math.max(0, -dot(sphereLight, forward)),
    lx = p.x + dot(sphereLight, right) * r * 0.75,
    ly = p.y - dot(sphereLight, up) * r * 0.75;
  primitives.push({
    depth,
    paint: () => {
      let fill = shade(0.82);
      if (r > 2.5) {
        fill = ctx.createRadialGradient(lx, ly, 0, lx, ly, r * 1.7);
        fill.addColorStop(0, shade(0.9 + 0.1 * facing));
        fill.addColorStop(1, shade(0.5));
      }
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
    }
  });
}
function sphere(center, radius, color = '#ffa04c') {
  const rgb = /^#[0-9a-f]{6}$/i.test(color) ? [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)) : [255, 160, 76];
  const p = project(center),
    pixels = p && (radius * focal) / p.d;
  if (projectRecorder)
    for (const side of [-radius, radius])
      for (const axis of [right, up]) project(center.map((v, i) => v + axis[i] * side));
  if (p && pixels < SMALL_SPHERE) {
    smallSphere(p, p.d - radius, pixels, rgb);
    return;
  }
  const lat = 10,
    lon = 16,
    light = sphereLight;
  function vertex(i, j) {
    const a = (Math.PI * i) / lat,
      b = (TAU * j) / lon;
    return [
      center[0] + radius * Math.sin(a) * Math.cos(b),
      center[1] + radius * Math.cos(a),
      center[2] + radius * Math.sin(a) * Math.sin(b)
    ];
  }
  for (let i = 0; i < lat; i++)
    for (let j = 0; j < lon; j++) {
      const a = vertex(i, j),
        b = vertex(i + 1, j),
        c = vertex(i + 1, j + 1),
        d = vertex(i, j + 1),
        normal = norm(
          vector(
            [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4, (a[2] + b[2] + c[2] + d[2]) / 4],
            center
          )
        );
      if (dot(normal, vector(eye, center)) < 0) continue;
      const k = 0.48 + 0.52 * Math.max(0, dot(normal, light));
      polygon([a, b, c, d], `rgb(${Math.round(rgb[0] * k)},${Math.round(rgb[1] * k)},${Math.round(rgb[2] * k)})`);
    }
}
// 全站物理量固定色（場景是淺色背景，比 lab.css 的 --q-* 深一階）；合力另用較粗箭桿，不只靠顏色辨識。
const quantityColors = { velocity: '#06647b', acceleration: '#9a4a06', force: '#a8291f' };
function arrow(a, b, color, text) {
  segment(a, b, color, color === quantityColors.force ? 4.5 : 3);
  const A = project(a),
    B = project(b);
  if (!A || !B || Math.hypot(A.x - B.x, A.y - B.y) < 3) return;
  const px = labelSize(12),
    font = `bold ${px}px system-ui`;
  primitives.push({
    depth: B.d - 0.002 * scale,
    paint: () => {
      const ang = Math.atan2(B.y - A.y, B.x - A.x);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(B.x, B.y);
      ctx.lineTo(B.x - 11 * Math.cos(ang - 0.4), B.y - 11 * Math.sin(ang - 0.4));
      ctx.lineTo(B.x - 11 * Math.cos(ang + 0.4), B.y - 11 * Math.sin(ang + 0.4));
      ctx.fill();
    }
  });
  if (!text) return;
  // 箭頭符號緊跟箭頭才看得懂：比一般標籤先放，一般標籤再避開它。
  primitives.push({
    depth: B.d * 1e-6,
    paint: () => {
      const { x, y, box } = placeLabel(text, B.x + 7, B.y - 7, font, px, 'left');
      keyLabels.push(box);
      ctx.font = font;
      ctx.textAlign = 'left';
      ctx.strokeStyle = '#e5f1efe0';
      ctx.lineWidth = 3;
      ctx.strokeText(text, x, y);
      ctx.fillStyle = '#19333f';
      ctx.fillText(text, x, y);
    }
  });
}
