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
}
// 手機寬度（< 600px）：標籤縮小。重疊避讓見 label()。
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
    depth = dot(d, forward);
  if (depth < scale * 0.015) return null;
  return {
    x: W / 2 + (dot(d, right) * focal) / depth,
    y: sceneCenterY() - (dot(d, up) * focal) / depth,
    d: depth
  };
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
function label(pos, text, color = '#355461', size = 11, minor = false) {
  const a = project(pos);
  if (!a) return;
  const px = labelSize(size),
    font = `600 ${px}px system-ui`;
  primitives.push({
    depth: a.d - 0.001 * scale,
    // 標籤避讓（所有寬度）：與已畫的標籤重疊時，依序上下錯開一行找空位，並畫細引線回到原錨點；
    // 次要標籤（格線刻度）找不到空位就略過，實驗標籤找不到空位時仍畫在原位。
    paint: () => {
      const step = px + 3;
      let y = a.y - 6,
        box = labelBox(text, a.x, y, font, px, 'center');
      const taken = b => overlaps(b, keyLabels) || overlaps(b, minorLabels);
      if (taken(box)) {
        let found = null;
        for (const k of [-1, 1, -2, 2, -3, 3]) {
          const candidate = labelBox(text, a.x, a.y - 6 + k * step, font, px, 'center');
          if (!taken(candidate)) {
            found = { y: a.y - 6 + k * step, box: candidate };
            break;
          }
        }
        if (found) ({ y, box } = found);
        else if (minor) return;
      }
      (minor ? minorLabels : keyLabels).push(box);
      if (Math.abs(y - (a.y - 6)) > step * 1.5) {
        ctx.strokeStyle = '#5a6f7580';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - 4);
        ctx.lineTo(a.x, y < a.y ? y + 3 : y - px);
        ctx.stroke();
      }
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.fillStyle = color;
      ctx.strokeStyle = '#e5f1efcc';
      ctx.lineWidth = 3;
      ctx.strokeText(text, a.x, y);
      ctx.fillText(text, a.x, y);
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
  if (W < 600) keyLabels.push(labelBox(text, B.x + 7, B.y - 7, font, px, 'left'));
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
      ctx.font = font;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#19333f';
      ctx.fillText(text, B.x + 7, B.y - 7);
    }
  });
}
