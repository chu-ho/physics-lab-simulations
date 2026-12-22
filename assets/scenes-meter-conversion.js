'use strict';
function drawMeterConversion(s) {
  const ink = '#46616a',
    meter = '#80533d',
    warm = '#a15b36',
    p = params,
    sim = simulation,
    d = sim.design;
  const at = (x, y, z = 0) => [x, y, z];
  const wire = (x1, y1, x2, y2, color = ink) => segment(at(x1, y1), at(x2, y2), color, 3);
  const text = (x, y, value, color = ink, size = 11) => label([x, y, 0.2], value, color, size);
  const ohm = R =>
    R >= 1000 ? (R / 1000).toFixed(R >= 10000 ? 1 : 2) + ' kΩ' : R >= 10 ? R.toFixed(1) + ' Ω' : R.toFixed(3) + ' Ω';
  const resistorH = (x, y, w, color, name, dy = 0.42) => {
    box(at(x, y), [w, 0.32, 0.32], color);
    text(x, y + dy, name, meter, 10);
  };
  const resistorV = (x, y, h, color, name, dx) => {
    box(at(x, y), [0.32, h, 0.32], color);
    text(x + dx, y, name, meter, 10);
  };
  const frame = (x0, y0, x1, y1, name, nx, ny) => {
    for (const [a, b, c, e] of [
      [x0, y0, x1, y0],
      [x1, y0, x1, y1],
      [x1, y1, x0, y1],
      [x0, y1, x0, y0]
    ])
      segment(at(a, b), at(c, e), '#93a5ab', 1, true);
    text(nx, ny, name, '#6b8087', 10);
  };
  // 檢流計刻度盤：0 在左、滿刻度在右，超量程時指針停在右端
  const gauge = (c, frac) => {
    box(at(c[0], c[1], -0.05), [1.2, 0.95, 0.3], '#d9cdb8');
    const pivot = [c[0], c[1] - 0.32],
      dial = [];
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI * (0.15 + (0.7 * i) / 16);
      dial.push(at(pivot[0] + 0.52 * Math.cos(a), pivot[1] + 0.68 * Math.sin(a), 0.115));
    }
    dial.push(at(pivot[0], pivot[1], 0.115));
    polygon(dial, '#f7f2e6', '#9a8a70');
    for (let k = 0; k <= 10; k++) {
      const a = Math.PI * (0.82 - 0.64 * (k / 10));
      segment(
        at(pivot[0] + 0.5 * Math.cos(a), pivot[1] + 0.64 * Math.sin(a), 0.12),
        at(pivot[0] + (k % 5 ? 0.45 : 0.4) * Math.cos(a), pivot[1] + (k % 5 ? 0.58 : 0.52) * Math.sin(a), 0.12),
        '#8d7f6a',
        1
      );
    }
    const f = Math.min(1, Math.max(0, frac)),
      a = Math.PI * (0.82 - 0.64 * f);
    segment(
      at(pivot[0], pivot[1], 0.13),
      at(pivot[0] + 0.55 * Math.cos(a), pivot[1] + 0.62 * Math.sin(a), 0.13),
      '#a8291f',
      2
    );
    sphere(at(pivot[0], pivot[1], 0.13), 0.04, ink);
    text(c[0] - 0.5, c[1] - 0.72, '0', '#6b5a3a', 9);
    text(
      c[0] + 0.5,
      c[1] - 0.72,
      sim.range * (sim.mode === 1 ? 1 : 1000) + (sim.mode === 1 ? ' V' : ' mA'),
      '#6b5a3a',
      9
    );
  };
  // 電池（左側，＋極在上）
  const left = -3.4,
    top = 3.6,
    base = 0.8;
  wire(left, base, left, 2.1);
  wire(left - 0.18, 2.1, left + 0.18, 2.1);
  wire(left - 0.32, 2.3, left + 0.32, 2.3, '#ba6650');
  wire(left, 2.3, left, top);
  text(left - 0.95, 2.2, 'ε(t) ' + s.source.toFixed(2) + ' V', '#ba6650', 11);
  const over = s.deflection > 100 + 1e-9;
  const unit = sim.unit;
  if (sim.mode === 0) {
    // 改裝的安培計：檢流計 ∥ 分流電阻 R_s，串聯在電源與負載 R 之間
    const x0 = -2.2,
      x1 = 1.2,
      right = 3.4;
    wire(left, top, x0, top);
    wire(x0, top, x0, 4.3);
    wire(x0, top, x0, 2.9);
    wire(x0, 4.3, -1.1, 4.3);
    gauge([-0.5, 4.3], s.deflection / 100);
    wire(0.1, 4.3, x1, 4.3);
    wire(x0, 2.9, -1.0, 2.9);
    resistorH(-0.5, 2.9, 1.0, '#c3a8d8', 'R_s ' + ohm(d.shunt), -0.62);
    wire(0.0, 2.9, x1, 2.9);
    wire(x1, 2.9, x1, 4.3);
    wire(x1, top, right, top);
    frame(x0 - 0.25, 2.45, x1 + 0.25, 5.0, '改裝的安培計 R_A = ' + ohm(d.RA), -0.5, 5.15);
    text(-1.65, 3.85, 'R_g ' + p.rg + ' Ω', meter, 10);
    wire(right, top, right, 2.6);
    resistorV(right, 2.2, 0.8, '#9fb7a8', '負載 R ' + p.loadA + ' Ω', -0.95);
    wire(right, 1.8, right, base);
    wire(right, base, left, base);
    text(
      0,
      0.1,
      '讀數 ' +
        s.reading.toFixed(2) +
        ' mA · 理想 ε/R = ' +
        s.ideal.toFixed(2) +
        ' mA · 負載誤差 ' +
        s.loadError.toFixed(2) +
        ' %',
      ink,
      11
    );
  } else {
    // 分壓電路：兩個相同電阻 R；改裝的伏特計（R_m 串聯檢流計）量下方 R 的電壓
    const xr = 1.2,
      xv = 3.3,
      mid = 2.2;
    wire(left, top, xr, top);
    wire(xr, top, xr, 3.3);
    resistorV(xr, 2.9, 0.8, '#9fb7a8', 'R ' + ohm(p.loadV), -0.8);
    wire(xr, 2.5, xr, 1.9);
    resistorV(xr, 1.5, 0.8, '#9fb7a8', 'R ' + ohm(p.loadV), -0.8);
    wire(xr, 1.1, xr, base);
    sphere(at(xr, mid), 0.07, ink);
    wire(xr, mid, xv - 0.9, mid);
    wire(xv - 0.9, mid, xv - 0.9, 4.0);
    wire(xv - 0.9, 4.0, xv - 0.6, 4.0);
    resistorH(xv, 4.0, 0.9, '#c3a8d8', 'R_m ' + ohm(d.multiplier));
    wire(xv + 0.45, 4.0, xv + 0.9, 4.0);
    wire(xv + 0.9, 4.0, xv + 0.9, 2.6);
    gauge([xv, 1.9], s.deflection / 100);
    wire(xv + 0.9, 2.6, xv + 0.9, 1.9);
    wire(xv + 0.9, 1.9, xv + 0.6, 1.9);
    wire(xv - 0.6, 1.9, xv - 0.6, base);
    wire(xv - 0.6, base, left, base);
    frame(xv - 0.8, 1.1, xv + 1.05, 4.55, '改裝的伏特計 R_V = ' + ohm(d.RV), xv, 4.95);
    text(xv + 1.55, 2.3, 'R_g ' + p.rg + ' Ω', meter, 10);
    text(
      0,
      0.1,
      '讀數 ' +
        s.reading.toFixed(3) +
        ' V · 理想 ε/2 = ' +
        s.ideal.toFixed(3) +
        ' V · 負載誤差 ' +
        s.loadError.toFixed(2) +
        ' %',
      ink,
      11
    );
  }
  text(
    0,
    -0.35,
    '檢流計 I_g = ' +
      p.ig +
      ' μA · 目前流過 ' +
      s.galv.toFixed(1) +
      ' μA（指針 ' +
      s.deflection.toFixed(1) +
      ' %）' +
      (over ? ' · 超過量程！' : ''),
    over ? '#a8291f' : warm,
    11
  );
  text(
    -0.4,
    -0.8,
    sim.mode === 0
      ? 'R_s = I_gR_g/(I − I_g) = ' + ohm(d.shunt) + '（量程 ' + p.ampRange + ' ' + unit + '）'
      : 'R_m = V/I_g − R_g = ' + ohm(d.multiplier) + '（量程 ' + p.voltRange + ' ' + unit + '）',
    meter,
    11
  );
}
