'use strict';
// 拍頻：兩支音叉 f₁、f₂（音叉 2 可加夾子降低頻率）在麥克風處疊加，y = A₁ sin 2πf₁t + A₂ sin 2πf₂t。
// 包絡 R(t) = |A₁ + A₂ e^{i2π(f₂−f₁)t}|，拍頻 |f₁ − f₂|；不等幅時包絡最小值 |A₁ − A₂| 不為零。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const DURATION = 8,
    TINE_MASS = 40; // 音叉臂端的等效質量（g，示意）：f₂ = f₂₀ √(m/(m + m夾))
  function setup(p) {
    const f1 = p.f1,
      f2 = p.f20 * Math.sqrt(TINE_MASS / (TINE_MASS + p.clip)),
      A1 = 1,
      A2 = p.ratio,
      df = f2 - f1,
      beat = Math.abs(df);
    const y1 = t => A1 * Math.sin(2 * Math.PI * f1 * t),
      y2 = t => A2 * Math.sin(2 * Math.PI * f2 * t);
    // 以 f₁ 為載波的相量：y = Im[(A₁ + A₂ e^{i2πΔf t}) e^{i2πf₁t}]
    const envelope = t => Math.hypot(A1 + A2 * Math.cos(2 * Math.PI * df * t), A2 * Math.sin(2 * Math.PI * df * t));
    // 包絡最小（最弱）出現在 cos(2πΔf t) = −1
    const minima = [];
    if (beat > 1e-9 && A2 > 0)
      for (let n = 0; (n + 0.5) / beat <= DURATION + 1e-12 && minima.length < 40; n++) minima.push((n + 0.5) / beat);
    return { f1, f2, A1, A2, df, beat, y1, y2, envelope, minima, period: beat > 1e-9 ? 1 / beat : Infinity };
  }
  M.register(
    'beats',
    '拍頻：兩支音叉的疊加',
    '聲音',
    'beats',
    [
      P('f1', '音叉 1 頻率 f₁', 250, 270, 0.5, 256, 'Hz'),
      P('f20', '音叉 2 原頻率（未加夾子）', 250, 270, 0.5, 256, 'Hz'),
      P('clip', '音叉 2 夾子質量（降低 f₂）', 0, 3, 0.1, 1, 'g'),
      P('ratio', '振幅比 A₂/A₁', 0, 1, 0.05, 1),
      { ...P('zoom', '示波器時間窗：0 數秒（看拍）／1 25 ms（看載波）', 0, 1, 1, 0), visual: true }
    ],
    [
      metric('beatFreq', '拍頻 |f₁ − f₂|', 'Hz'),
      metric('envelope', '合成振幅（包絡）', 'A₁'),
      metric('f2', '音叉 2 頻率 f₂', 'Hz')
    ],
    'y = A₁ sin 2πf₁t + A₂ sin 2πf₂t；A₁ = A₂ = A 時 y = 2A cos(π(f₁−f₂)t) sin(π(f₁+f₂)t) · 拍頻 f_b = |f₁ − f₂|，拍週期 1/|f₁ − f₂| · 包絡介於 |A₁ − A₂| 與 A₁ + A₂',
    '兩支音叉視為等幅、不衰減的純音源，麥克風收到的位移（任意單位，以 A₁ 為 1）是兩者的線性疊加，忽略傳播相位差與房間反射（只影響初相位）。音叉 2 加夾子後臂端等效質量由 40 g（示意值）增加，頻率按 f₂ = f₂₀ √(m/(m+m夾)) 降低，1 g 約降 3 Hz。包絡以相量 |A₁ + A₂ e^{i2π(f₂−f₁)t}| 計算。音叉以實際時間播放：幾百赫茲的振動在畫面上看起來像模糊，示波器的數秒時間窗顯示拍的包絡，25 ms 時間窗顯示載波波形。',
    [
      '先預測：f₁ = 256 Hz、f₂ = 253 Hz 時每秒聽到幾次強弱變化？從示波器量拍週期驗證。',
      '把夾子質量調大，拍變快還是變慢？兩支音叉頻率相同時會怎樣？',
      '把振幅比調成 0.5，包絡最小值還會是零嗎？讀出最大與最小包絡，和 A₁ ± A₂ 比較。'
    ],
    p => {
      const c = setup(p);
      const events = c.minima.slice(0, 12).map((t, i) => ({
        t,
        label:
          `第 ${i + 1} 次最弱（包絡 ${Math.abs(c.A1 - c.A2).toFixed(2)}）` +
          (i === 1 ? `，拍週期 ${c.period.toFixed(3)} s` : '')
      }));
      if (c.beat < 1e-9) events.push({ t: 0, label: 'f₁ = f₂：包絡固定，沒有拍' });
      return trajectory(
        DURATION,
        t => {
          const y1 = c.y1(t),
            y2 = c.y2(t),
            R = c.envelope(t);
          return {
            x: 0,
            y: 3.2,
            z: -1.6,
            displacement: y1 + y2,
            y1,
            y2,
            envelope: R,
            intensity: R * R,
            beatFreq: c.beat,
            f2: c.f2,
            beatPhase: c.beat > 1e-9 ? (t * c.beat) % 1 : 0
          };
        },
        {
          beats: c,
          events,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          schematic: true,
          bounds: { min: [-5.2, -0.6, -2.6], max: [5.2, 6.3, 2.2] },
          scaleNote: '實際時間播放；示波器縱軸以 A₁ 為 1，音叉振動幅度示意放大。',
          endLabel: '觀察結束'
        }
      );
    },
    'models/beats.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: 0.2, pitch: 0.28 };
  def.plotMetrics = [
    metric('envelope', '合成振幅（包絡）', 'A₁'),
    metric('intensity', '相對聲強 ∝ 包絡²', 'A₁²'),
    metric('beatPhase', '拍的相位（0→1 為一拍）', ''),
    metric('beatFreq', '拍頻', 'Hz')
  ];
  M.Beats = { setup, DURATION, TINE_MASS };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
