'use strict';
// 實驗數據模式：隱藏待測量的真值，讀數依儀器刻度取整並帶隨機誤差；學生自己記錄、作圖、擬合，最後才看參考值。
// 只對模型有 def.lab 的實驗出現，預設關閉。def.lab 的欄位見 docs/ARCHITECTURE.md「實驗數據模式」。
// 誤差由（組別、資料表、已記錄筆數、目前設定）決定：畫面顯示的就是會記下的值，同一組在任何電腦上都得到同樣的未知量。
const LAB_GROUPS = 40;
function labNormal(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  const next = () => {
    h = (h + 0x6d2b79f5) | 0;
    let q = Math.imul(h ^ (h >>> 15), h | 1);
    q ^= q + Math.imul(q ^ (q >>> 7), q | 61);
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
  };
  // 截在 ±2.5σ，單一讀數不會離譜到像看錯刻度
  const z = Math.sqrt(-2 * Math.log(Math.max(1e-12, next()))) * Math.cos(2 * Math.PI * next());
  return Math.max(-2.5, Math.min(2.5, z));
}
function labRead(lab, group, key, serial, p) {
  const visible = Object.keys(p)
      .filter(id => !lab.hidden.includes(id))
      .map(id => p[id])
      .join(),
    seed = group + '|' + key + '|';
  return lab.read(
    p,
    i => labNormal(seed + serial + '|' + visible + '|' + i),
    name => labNormal(group + '|' + name)
  );
}
// 最小平方直線；x 全部相同時沒有直線。
function labFit(points) {
  const n = points.length;
  if (n < 2) return null;
  const mx = points.reduce((s, q) => s + q[0], 0) / n,
    my = points.reduce((s, q) => s + q[1], 0) / n,
    sxx = points.reduce((s, q) => s + (q[0] - mx) ** 2, 0),
    sxy = points.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0),
    syy = points.reduce((s, q) => s + (q[1] - my) ** 2, 0);
  if (!(sxx > 1e-12 * Math.max(1, mx * mx))) return null;
  const slope = sxy / sxx;
  return { slope, intercept: my - slope * mx, r2: syy > 0 ? (sxy * sxy) / (sxx * syy) : 1 };
}
// 平均、樣本標準差與 A 類標準不確定度 s/√N
function labStats(values) {
  const n = values.length,
    mean = values.reduce((s, v) => s + v, 0) / n,
    sd = n > 1 ? Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / (n - 1)) : NaN;
  return { n, mean, sd, uA: sd / Math.sqrt(n) };
}

let lab = null; // { group, fit, reference, key }，null 表示關閉
const labTables = new Map();
let labCache = { signature: null, value: null };
function labActive() {
  return !!lab;
}
function labHides(id) {
  return !!lab && def.lab.hidden.includes(id);
}
function labTableName(set = def.lab.set(params)) {
  return 'physicsLab.lab.' + def.id + '.' + lab.group + '.' + set.key;
}
// 資料表 { rows, serial }；暫存在分頁的 sessionStorage，重新整理不會遺失，關閉分頁即清除。
function labTable() {
  const name = labTableName();
  if (!labTables.has(name)) {
    let table = { rows: [], serial: 0 };
    try {
      const saved = JSON.parse(sessionStorage.getItem(name));
      if (saved && Array.isArray(saved.rows)) table = saved;
    } catch {}
    labTables.set(name, table);
  }
  return labTables.get(name);
}
function labSave() {
  try {
    sessionStorage.setItem(labTableName(), JSON.stringify(labTable()));
  } catch {}
}
function labRows() {
  if (!lab) return [];
  const set = def.lab.set(params),
    rows = labTable().rows.slice();
  return set.sort ? rows.sort(set.sort) : rows;
}
function labPoints() {
  const set = def.lab.set(params);
  return labRows().map((r, i) => [set.x.of(r, i), set.y.of(r, i)]);
}
function labReading() {
  const key = def.lab.set(params).key,
    serial = labTable().serial,
    signature = JSON.stringify([def.id, lab.group, key, serial, params]);
  if (labCache.signature !== signature)
    labCache = { signature, value: labRead(def.lab, lab.group, key, serial, params) };
  return labCache.value;
}
// 實驗模式下，讀數列、場景電表與文字摘要都改用帶誤差的讀數；待測量不顯示。
function labOverlay(s) {
  return lab ? Object.assign(s, labReading().state) : s;
}
function labText(key) {
  return lab ? labReading().text[key] : undefined;
}
function labApplyUnknown() {
  Object.assign(params, def.lab.unknown(lab.group));
}
// 切換實驗或網址帶 lab=組別 時，在建立控制項之前呼叫。
function labSelect(raw) {
  const group = Number(raw);
  lab =
    def.lab && Number.isInteger(group) && group >= 1 && group <= LAB_GROUPS
      ? { group, fit: false, reference: false, key: null }
      : null;
  if (lab) {
    labApplyUnknown();
    $('labPanel').open = true;
  }
}
function labSwitch(group) {
  const previousTime = t,
    wasRunning = running,
    hidden = def.lab.hidden;
  if (group === null) {
    lab = null;
    for (const p of def.params) if (hidden.includes(p.id)) params[p.id] = p.value;
  } else {
    lab = { group, fit: false, reference: false, key: null };
    labApplyUnknown();
  }
  for (const id of hidden) $('param-' + id).value = params[id];
  setup(false, true);
  t = Math.min(previousTime, simulation.duration);
  running = wasRunning && t < simulation.duration;
  updateUI();
  syncURL();
}
const labNumber = (v, digits) => (Number.isFinite(v) ? v.toFixed(digits) : '—');
const labUnit = unit => (unit ? (unit === '°' ? unit : ' ' + unit) : '');
function labCell(tag, text) {
  const cell = document.createElement(tag);
  cell.textContent = text;
  return cell;
}
function labRender() {
  const panel = $('labPanel');
  if (!panel) return;
  panel.hidden = !def.lab;
  $('export').hidden = !!lab;
  if (!def.lab) return;
  $('labToggle').checked = !!lab;
  $('labGroupRow').hidden = $('labBody').hidden = !lab;
  $('labSheet').setAttribute('href', 'worksheet.html?experiment=' + def.id);
  $('labGuide').setAttribute('href', 'worksheet.html?experiment=' + def.id + '&teacher=1');
  if (!lab) return;
  $('derivationPanel').hidden = $('plotModeChoice').hidden = $('plotMetricChoice').hidden = true;
  $('labGroup').value = lab.group;
  const set = def.lab.set(params),
    reading = labReading(),
    rows = labRows();
  if (lab.key !== set.key) {
    lab.key = set.key;
    lab.reference = false;
  }
  $('labTitle').textContent = set.title + '：已記 ' + rows.length + ' 筆';
  $('labRecord').disabled = !!reading.blocked;
  const warn = set.warn ? set.warn(rows) : '';
  $('labStatus').textContent = reading.blocked || warn || (rows.length < 3 && set.hint) || '';
  const head = document.createElement('tr');
  head.append(...set.columns.map(c => labCell('th', c.label)));
  $('labTable').replaceChildren(
    head,
    ...rows.map((r, i) => {
      const tr = document.createElement('tr');
      tr.append(...set.columns.map(c => labCell('td', c.text(r, i))));
      return tr;
    })
  );
  $('labUndo').disabled = $('labClear').disabled = $('labExport').disabled = !rows.length;
  $('labFit').checked = lab.fit;
  const lines = [],
    fit = rows.length >= 3 ? labFit(labPoints()) : null,
    results = fit ? set.results(fit) : [];
  if (lab.fit && rows.length < 3) lines.push('至少三筆才能擬合。');
  else if (lab.fit && !fit) lines.push('橫軸的值都相同，畫不出直線：改變設定再記錄。');
  else if (lab.fit) {
    lines.push(
      set.y.label +
        ' = ' +
        fit.slope.toPrecision(4) +
        ' × ' +
        set.x.label +
        (fit.intercept < 0 ? ' − ' : ' + ') +
        Math.abs(fit.intercept).toPrecision(3) +
        '（R² = ' +
        fit.r2.toFixed(4) +
        '）'
    );
    for (const q of results) lines.push(q.label + ' = ' + labNumber(q.value, q.digits) + labUnit(q.unit));
  }
  if (lab.fit && set.average && rows.length >= 2) {
    const a = set.average,
      s = labStats(rows.map(a.of));
    lines.push(
      a.label + ' 平均 ' + labNumber(s.mean, a.digits) + labUnit(a.unit) + '，標準差 ' + labNumber(s.sd, a.digits + 1),
      'A 類不確定度 s/√N = ' + labNumber(s.uA, a.digits + 1) + labUnit(a.unit)
    );
  }
  $('labResult').textContent = lines.join('\n');
  // 先有自己的結果，才能對照參考值
  const ref = set.reference;
  $('labReference').disabled = rows.length < 3;
  $('labReference').textContent = lab.reference ? '隱藏參考值' : '顯示參考值';
  const parts = [];
  if (lab.reference && ref.value !== undefined) {
    parts.push(ref.label + '：' + labNumber(ref.value, ref.digits) + labUnit(ref.unit));
    const mine = results.find(q => q.key === ref.key);
    if (mine)
      parts.push(
        '你的結果 ' +
          labNumber(mine.value, mine.digits) +
          labUnit(mine.unit) +
          '，相差 ' +
          (100 * Math.abs(mine.value / ref.value - 1)).toFixed(1) +
          '%'
      );
  }
  if (lab.reference && ref.note) parts.push(ref.note);
  $('labReferenceText').textContent = parts.join('\n');
  dirty = true;
}
function labRecord() {
  const reading = labReading();
  if (reading.blocked) return;
  const table = labTable();
  table.rows.push(reading.row);
  table.serial++;
  labSave();
  labRefresh();
}
function labRefresh() {
  labRender();
  updateUI();
}
function labExport() {
  const set = def.lab.set(params);
  downloadCSV(def.id + '-lab-' + lab.group + '.csv', [
    '# ' + def.title + '，' + set.title + '，第 ' + lab.group + ' 組',
    set.columns.map(c => c.label).join(','),
    ...labRows().map((r, i) => set.columns.map(c => c.text(r, i)).join(','))
  ]);
}
// 圖表面板在實驗模式改畫學生自己的數據點
function drawLabPlot(g, w, h) {
  const set = def.lab.set(params),
    points = labPoints(),
    fit = lab.fit && points.length >= 3 ? labFit(points) : null,
    axis = q => q.label + (q.unit ? '（' + q.unit + '）' : ''),
    top = v => (v > 0 ? v * 1.12 : 1),
    xMax = top(Math.max(0, ...points.map(q => q[0]))),
    yMax = top(Math.max(0, ...points.map(q => q[1]))),
    left = 48,
    right = w - 14,
    head = 12,
    bottom = h - 20,
    X = x => left + ((right - left) * x) / xMax,
    Y = y => bottom - ((bottom - head) * y) / yMax;
  $('plotLabel').textContent = axis(set.y) + ' 對 ' + axis(set.x);
  $('plotScope').textContent = points.length
    ? '● 你的數據' + (fit ? '　— 擬合直線' : '')
    : '還沒有數據：先按「記錄這一筆」';
  $('plot').setAttribute('aria-label', $('plotLabel').textContent + '，共 ' + points.length + ' 個數據點');
  g.font = '10px system-ui';
  g.lineWidth = 0.6;
  for (let i = 0; i <= 4; i++) {
    const x = (xMax * i) / 4,
      y = (yMax * i) / 4;
    g.strokeStyle = i ? '#546c7655' : '#546c76';
    g.beginPath();
    g.moveTo(X(x), head);
    g.lineTo(X(x), bottom);
    g.moveTo(left, Y(y));
    g.lineTo(right, Y(y));
    g.stroke();
    g.fillStyle = '#c1d1d7';
    g.textAlign = i === 4 ? 'right' : 'center';
    g.fillText(x.toPrecision(3), X(x), bottom + 14);
    g.textAlign = 'right';
    g.fillText(y.toPrecision(3), left - 5, Y(y) + 3);
  }
  if (fit) {
    // 直線只畫在圖框內
    let a = 0,
      b = xMax;
    if (Math.abs(fit.slope) > 1e-12) {
      const at0 = -fit.intercept / fit.slope,
        at1 = (yMax - fit.intercept) / fit.slope;
      a = Math.max(a, Math.min(at0, at1));
      b = Math.min(b, Math.max(at0, at1));
    }
    if (b > a) {
      g.strokeStyle = '#8ee0c0';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(X(a), Y(fit.intercept + fit.slope * a));
      g.lineTo(X(b), Y(fit.intercept + fit.slope * b));
      g.stroke();
    }
  }
  g.fillStyle = '#ffb36b';
  for (const [x, y] of points) {
    g.beginPath();
    g.arc(X(x), Y(y), 3.5, 0, 2 * Math.PI);
    g.fill();
  }
}
function labWire() {
  $('labToggle').addEventListener('change', () => labSwitch($('labToggle').checked ? +$('labGroup').value || 1 : null));
  $('labGroup').addEventListener('change', () =>
    labSwitch(Math.max(1, Math.min(LAB_GROUPS, Math.round(+$('labGroup').value) || 1)))
  );
  $('labRecord').onclick = labRecord;
  $('labUndo').onclick = () => {
    const table = labTable(),
      last = table.rows.pop();
    if (last) labSave();
    labRefresh();
  };
  $('labClear').onclick = () => {
    labTable().rows.length = 0;
    labSave();
    labRefresh();
  };
  $('labExport').onclick = labExport;
  $('labFit').addEventListener('change', () => {
    lab.fit = $('labFit').checked;
    labRender();
  });
  $('labReference').onclick = () => {
    lab.reference = !lab.reference;
    labRender();
  };
}
if (typeof module !== 'undefined' && module.exports)
  module.exports = { LAB_GROUPS, labNormal, labRead, labFit, labStats };
