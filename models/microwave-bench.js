'use strict';
// 微波實驗台：同一組發射器與接收器做偏振、反射、折射與駐波四個實驗。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const RAD = Math.PI / 180,
    C = 29.9792458, // cm·GHz
    LOBE = 14, // 接收角瓣的半高全寬（°）
    RHO = 0.9, // 金屬板反射波與入射波到達探針時的振幅比
    NAMES = ['偏振', '反射', '折射', '駐波'];
  const cos2 = a => Math.cos(a * RAD) ** 2,
    lobe = d => Math.exp(-4 * Math.LN2 * (d / LOBE) ** 2),
    wavelength = p => C / p.f,
    // 金屬條沿某方向時，穿透的電場與它垂直；以鉛直為 0°
    passAxis = bars => bars - 90,
    deviation = (n, apex) => Math.asin(n * Math.sin(apex * RAD)) / RAD - apex;
  // 沿途的電場：每過一片只留下沿穿透方向的分量。回傳各段的 {振幅, 方向}。
  function fields(p) {
    const out = [{ amp: 1, axis: 0 }],
      bars = [p.g1, p.g2].slice(0, p.grids);
    for (const b of bars) {
      const last = out.at(-1),
        axis = passAxis(b);
      out.push({ amp: last.amp * Math.cos((axis - last.axis) * RAD), axis });
    }
    return out;
  }
  function polarized(p) {
    const last = fields(p).at(-1),
      axis = p.rx ? 0 : last.axis;
    return 100 * last.amp ** 2 * cos2(axis - last.axis);
  }
  // 最後一片的穿透方向與它前面電場方向的夾角，折回 0–90°
  function crossing(p) {
    const f = fields(p);
    if (f.length < 2) return 0;
    const d = Math.abs(f.at(-1).axis - f.at(-2).axis) % 180;
    return d > 90 ? 180 - d : d;
  }
  const standing = (x, lambda) => {
    const phase = (4 * Math.PI * x) / lambda;
    return (100 * (1 - 2 * RHO * Math.cos(phase) + RHO * RHO)) / (1 + RHO) ** 2;
  };
  const peakOf = p => (p.mode === 1 ? p.inc : p.mode === 2 ? deviation(p.n, p.apex) : 0);
  // 接收器讀數（0–100）；shift 是該次對準造成的角度偏移
  function intensity(p, shift = 0) {
    if (p.mode === 0) return polarized(p);
    if (p.mode === 1) return 100 * lobe(p.arm - p.inc - shift);
    if (p.mode === 2) return 85 * lobe(p.dev - peakOf(p) - shift);
    return standing(p.probe, wavelength(p));
  }
  // 桌面配置（場景與拖曳把手共用）。角度實驗的轉軸在原點；駐波的金屬板在 PLATE，1 cm 畫成 CM。
  const LAYOUT = { y: 1.35, arm: 3.3, plate: 3.4, cm: 0.5 };
  const armPoint = p =>
    p.mode === 1
      ? [LAYOUT.arm * Math.sin(p.arm * RAD), LAYOUT.y, LAYOUT.arm * Math.cos(p.arm * RAD)]
      : [LAYOUT.arm * Math.cos(p.dev * RAD), LAYOUT.y, LAYOUT.arm * Math.sin(p.dev * RAD)];
  const level = { point: [0, LAYOUT.y, 0], normal: [0, 1, 0] };
  function handles(p) {
    if (p.mode === 1)
      return [{ hit: armPoint(p), plane: level, toParams: q => ({ arm: Math.atan2(q[0], q[2]) / RAD }) }];
    if (p.mode === 2)
      return [{ hit: armPoint(p), plane: level, toParams: q => ({ dev: Math.atan2(q[2], q[0]) / RAD }) }];
    if (p.mode === 3)
      return [
        {
          hit: [LAYOUT.plate - LAYOUT.cm * p.probe, LAYOUT.y, 0],
          plane: level,
          toParams: q => ({ probe: (LAYOUT.plate - q[0]) / LAYOUT.cm })
        }
      ];
    return [];
  }
  const only =
    (...modes) =>
    p =>
      modes.includes(p.mode);
  M.register(
    'microwave-bench',
    '微波實驗台：偏振、反射、折射與駐波',
    '波動光學',
    'microwave-bench',
    [
      P('mode', '實驗：0偏振／1反射／2折射／3駐波', 0, 3, 1, 0),
      P('grids', '金屬柵：0不放／1放一片／2放兩片', 0, 2, 1, 2),
      P('g1', '第一片金屬條與鉛直的夾角', 0, 180, 5, 90, '°'),
      P('g2', '第二片金屬條與鉛直的夾角', 0, 180, 5, 45, '°'),
      P('rx', '接收器：0跟著最後一片轉／1固定鉛直', 0, 1, 1, 0),
      P('inc', '入射角', 10, 80, 1, 40, '°'),
      P('arm', '接收臂與法線的夾角', 0, 90, 0.5, 40, '°'),
      P('apex', '稜鏡頂角', 10, 35, 1, 25, '°'),
      P('dev', '接收臂偏離直進方向的角度', 0, 45, 0.5, 16, '°'),
      P('probe', '探針到金屬板的距離', 1, 12, 0.05, 4.3, 'cm'),
      P('f', '微波頻率', 8, 12, 0.1, 10.5, 'GHz'),
      P('n', '稜鏡材料的折射率', 1.4, 1.7, 0.01, 1.55)
    ],
    [
      metric('I', '接收器讀數（最大為 100）', ''),
      metric('lambda', '波長 λ = c/f', 'cm'),
      metric('half', '駐波相鄰極小的間距 λ/2', 'cm')
    ],
    '馬呂斯定律 I = I₀cos²θ · 反射角 = 入射角 · 折射 n sin A = sin(A + δ) · 駐波相鄰節點相距 λ/2 · c = fλ',
    '發射器的電場沿鉛直方向。金屬條讓沿條方向的電場推動電子而被反射，只有垂直金屬條的電場能通過，所以「柵縫鉛直」反而擋住微波。反射與折射模式把接收器的角度響應畫成半高全寬 14° 的平滑角瓣，這個寬度與折射後的峰值 85 是示意；峰值所在角度依反射定律與司乃耳定律計算。稜鏡第一面與入射波垂直，只在第二面偏折。駐波模式中，金屬板表面是電場節點，反射波振幅取入射波的 0.9 倍，所以極小值不是 0；發射器與探針本身的反射忽略。播放時波形以慢動作顯示，實際頻率約 10¹⁰ Hz。',
    [
      '兩片金屬柵的條互相平行時，微波全通過或全擋住？先預測，再把第二片轉 90°。',
      '在反射模式固定入射角，慢慢移動接收臂。讀數最大時，接收臂在哪裡？',
      '駐波模式中，探針每移動多少公分會再遇到一次極小？用它算出波長，再乘以頻率。'
    ],
    p => {
      const lambda = wavelength(p),
        I = intensity(p),
        state = {
          I,
          lambda,
          half: lambda / 2,
          bars: p.grids === 1 ? p.g1 : p.g2,
          arm: p.arm,
          dev: p.dev,
          probe: p.probe,
          crossing: crossing(p)
        },
        last = p.grids === 1 ? 'g1' : 'g2',
        axis = [
          { key: 'bars', label: '最後一片金屬條的角度', unit: '°', min: 0, max: 180, id: last },
          { key: 'arm', label: '接收臂角度', unit: '°', min: 0, max: 90, id: 'arm' },
          { key: 'dev', label: '接收臂偏離角', unit: '°', min: 0, max: 45, id: 'dev' },
          { key: 'probe', label: '探針到金屬板的距離', unit: 'cm', min: 1, max: 12, id: 'probe' }
        ][p.mode],
        curve = x => intensity({ ...p, [axis.id]: x });
      return trajectory(8, () => ({ ...state }), {
        fields: fields(p),
        peak: peakOf(p),
        curve,
        axis,
        layout: LAYOUT,
        dragHandles: handles(p),
        positionPlot: {
          key: axis.key,
          label: axis.label,
          unit: axis.unit,
          min: axis.min,
          max: axis.max,
          title: NAMES[p.mode] + '：接收器讀數',
          menuLabel: '讀數對' + axis.label,
          yUnit: '',
          series: [{ label: '理論讀數', color: '#8ee0c0', value: curve }]
        },
        bounds: { min: [-4.8, -0.2, -2.6], max: [4.8, 4.4, 3.4] },
        hideGrid: () => true,
        hideFloor: true,
        hidePrimary: true,
        scaleNote:
          '器材大小為示意。駐波模式的探針位置依直尺刻度；波形的波長在駐波模式依同一比例畫出，其他模式放大顯示。',
        endLabel: '觀察結束'
      });
    },
    'models/microwave-bench.js'
  );
  const def = M.defs.at(-1);
  def.defaultPlotMode = 'position';
  def.initialView = { yaw: -0.42, pitch: 0.5 };
  const param = id => def.params.find(p => p.id === id);
  param('mode').refit = true;
  param('grids').when = param('rx').when = only(0);
  param('g1').when = p => p.mode === 0 && p.grids > 0;
  param('g2').when = p => p.mode === 0 && p.grids > 1;
  param('inc').when = param('arm').when = only(1);
  param('apex').when = param('dev').when = param('n').when = only(2);
  param('probe').when = only(3);
  // 實驗數據模式：頻率與折射率不公開；讀數有起伏，每次重擺器材有約 0.5° 的對準偏差。
  def.lab = {
    hidden: ['f', 'n'],
    unknown: group => ({
      f: +(9 + ((group * 11) % 26) / 10).toFixed(1),
      n: +(1.45 + ((group * 8) % 21) / 100).toFixed(2)
    }),
    read(p, draw, bias) {
      const shift = p.mode === 1 ? 0.5 * bias('inc' + p.inc) : p.mode === 2 ? 0.5 * bias('apex' + p.apex) : 0,
        exact = intensity(p, shift),
        I = +Math.max(0, exact + (0.3 + 0.004 * exact) * draw(0)).toFixed(1),
        theta = crossing(p);
      return {
        state: { I, lambda: NaN, half: NaN },
        text: { I: I.toFixed(1), lambda: '待測', half: '待測' },
        row: { I, theta, inc: p.inc, arm: p.arm, apex: p.apex, dev: p.dev, probe: p.probe },
        blocked:
          p.mode === 0 && !p.grids
            ? '先放上金屬柵，才有角度可以改變。'
            : (p.mode === 1 || p.mode === 2) && I < 55
              ? '讀數還小：移動接收臂，找到讀數最大的位置再記錄。'
              : p.mode === 3 && I > 12
                ? '探針不在極小位置：移到讀數最小的地方再記錄。'
                : ''
      };
    },
    set(p) {
      const reading = { label: '讀數', text: r => r.I.toFixed(1) },
        sin = a => Math.sin(a * RAD);
      if (p.mode === 0) {
        const f = fields(p),
          before = f.length > 1 ? 100 * f.at(-2).amp ** 2 : 100;
        return {
          key: ['pol', p.grids, p.rx, p.grids > 1 ? p.g1 : 0].join('-'),
          title: '偏振（' + p.grids + ' 片金屬柵，接收器' + (p.rx ? '固定鉛直）' : '跟著最後一片轉）'),
          columns: [
            { label: 'θ（°）', text: r => r.theta.toFixed(0) },
            { label: 'cos²θ', text: r => cos2(r.theta).toFixed(3) },
            reading
          ],
          x: { label: 'cos²θ', unit: '', of: r => cos2(r.theta) },
          y: { label: '讀數', unit: '', of: r => r.I },
          results: q => [{ key: 'I0', label: '斜率（θ = 0 的讀數）', value: q.slope, unit: '', digits: 1 }],
          reference: p.rx
            ? { note: '接收器固定鉛直時，它自己也只收鉛直分量，等於多一片偏振片，讀數對 cos²θ 不是直線。' }
            : { key: 'I0', label: '理想斜率', value: before, unit: '', digits: 1, note: '理想直線通過原點。' }
        };
      }
      if (p.mode === 1)
        return {
          key: 'reflect',
          title: '反射',
          columns: [
            { label: '入射角（°）', text: r => r.inc.toFixed(0) },
            { label: '反射角（°）', text: r => r.arm.toFixed(1) },
            reading
          ],
          x: { label: '入射角', unit: '°', of: r => r.inc },
          y: { label: '反射角', unit: '°', of: r => r.arm },
          results: q => [{ key: 'slope', label: '斜率', value: q.slope, unit: '', digits: 3 }],
          reference: { key: 'slope', label: '反射定律的斜率', value: 1, unit: '', digits: 3, note: '截距應為 0°。' }
        };
      if (p.mode === 2)
        return {
          key: 'refract',
          title: '折射',
          columns: [
            { label: 'A（°）', text: r => r.apex.toFixed(0) },
            { label: 'δ（°）', text: r => r.dev.toFixed(1) },
            { label: 'sin A', text: r => sin(r.apex).toFixed(3) },
            { label: 'sin(A+δ)', text: r => sin(r.apex + r.dev).toFixed(3) }
          ],
          x: { label: 'sin A', unit: '', of: r => sin(r.apex) },
          y: { label: 'sin(A+δ)', unit: '', of: r => sin(r.apex + r.dev) },
          results: q => [{ key: 'n', label: '折射率 n = 斜率', value: q.slope, unit: '', digits: 3 }],
          reference: { key: 'n', label: '材料的折射率', value: p.n, unit: '', digits: 2, note: '' }
        };
      return {
        key: 'standing',
        title: '駐波',
        // 依距離由小到大編號，所以必須逐一記下相鄰的極小
        sort: (a, b) => a.probe - b.probe,
        columns: [
          { label: '第幾個極小', text: (r, i) => String(i + 1) },
          { label: '距離（cm）', text: r => r.probe.toFixed(2) },
          reading
        ],
        x: { label: '第幾個極小', unit: '', of: (r, i) => i + 1 },
        y: { label: '距離', unit: 'cm', of: r => r.probe },
        hint: '從最靠近金屬板的極小開始，逐一記下相鄰的極小，中間不要跳過。',
        warn: rows => {
          const gaps = rows.slice(1).map((r, i) => r.probe - rows[i].probe);
          return gaps.length > 1 && Math.max(...gaps) > 1.5 * Math.min(...gaps)
            ? '相鄰間距差很多：可能跳過或重複了一個極小，檢查後刪掉重記。'
            : '';
        },
        results: q => [
          { key: 'lambda', label: '波長 λ = 2 × 斜率', value: 2 * q.slope, unit: 'cm', digits: 3 },
          { key: 'f', label: '頻率 f = c ÷ λ', value: C / (2 * q.slope), unit: 'GHz', digits: 2 }
        ],
        reference: { key: 'f', label: '發射器的頻率', value: p.f, unit: 'GHz', digits: 1, note: '' }
      };
    }
  };
  M.MicrowaveBench = { fields, intensity, crossing, deviation, standing, wavelength, armPoint, LAYOUT, RHO, LOBE, C };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
