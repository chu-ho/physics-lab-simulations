/* Harmonic least squares analysis; no claim of complete FFT or measured violin preset. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers,
    TAU = 2 * Math.PI,
    N = 12;
  const demo = [1, 0.62, 0.78, 0.42, 0.3, 0.24, 0.17, 0.2, 0.12, 0.09, 0.07, 0.05],
    phases = [0, 0.4, -0.8, 0.7, -0.4, 1.2, 0.3, -1, 0.5, 0.8, -0.3, 1];
  const data = { recording: null };
  let cachedRecording, cachedKey, cachedFit;
  function solve(A, b) {
    const n = b.length,
      a = A.map((r, i) => [...r, b[i]]);
    for (let j = 0; j < n; j++) {
      let k = j;
      for (let i = j + 1; i < n; i++) if (Math.abs(a[i][j]) > Math.abs(a[k][j])) k = i;
      [a[j], a[k]] = [a[k], a[j]];
      if (Math.abs(a[j][j]) < 1e-10) return null;
      const v = a[j][j];
      for (let q = j; q <= n; q++) a[j][q] /= v;
      for (let i = 0; i < n; i++)
        if (i !== j) {
          const v = a[i][j];
          for (let q = j; q <= n; q++) a[i][q] -= v * a[j][q];
        }
    }
    return a.map(r => r[n]);
  }
  function analyze(samples, rate, f, start = 0, seconds = 0.1) {
    if (!Number.isFinite(rate) || !Number.isFinite(f) || f <= 0 || 12 * f >= rate / 2)
      throw new Error('取樣率不足：第 12 諧波須低於取樣率的一半，請降低指定基頻或改用較高取樣率錄音。');
    const duration = samples.length / rate,
      window = Math.min(seconds, duration),
      begin = Math.max(0, Math.min(start, duration - window)),
      count = Math.min(8192, Math.floor(window * rate)),
      size = 2 * N + 1,
      G = Array.from({ length: size }, () => Array(size).fill(0)),
      rhs = Array(size).fill(0);
    if (count < 64 || window * f < 3) throw new Error('分析窗至少需要三個基頻週期。');
    let energy = 0;
    const rows = [];
    for (let i = 0; i < count; i++) {
      const tau = ((i + 0.5) * window) / count,
        x = (begin + tau) * rate,
        j = Math.min(samples.length - 2, Math.floor(x)),
        fraction = x - j,
        y = (samples[j] || 0) * (1 - fraction) + (samples[j + 1] || 0) * fraction,
        w = 0.5 - 0.5 * Math.cos((TAU * (i + 0.5)) / count),
        basis = [1];
      for (let n = 1; n <= N; n++) basis.push(Math.cos(TAU * n * f * tau), Math.sin(TAU * n * f * tau));
      rows.push({ basis, y, w });
      energy += w * y * y;
      for (let a = 0; a < size; a++) {
        rhs[a] += w * basis[a] * y;
        for (let b = 0; b <= a; b++) G[a][b] += w * basis[a] * basis[b];
      }
    }
    for (let a = 0; a < size; a++) for (let b = 0; b < a; b++) G[b][a] = G[a][b];
    const c = solve(G, rhs);
    if (!c) throw new Error('分析條件不足，請改變基頻或分析窗。');
    let err = 0;
    for (const r of rows) {
      const y = r.basis.reduce((s, v, j) => s + v * c[j], 0);
      err += r.w * (r.y - y) ** 2;
    }
    const real = [0],
      imag = [0];
    for (let n = 1; n <= N; n++) {
      real[n] = c[2 * n - 1];
      imag[n] = c[2 * n];
    }
    return { real, imag, start: begin, window, residual: energy > 1e-15 ? Math.sqrt(err / energy) : 0, dc: c[0] };
  }
  M.ViolinFourier = { data, analyze };
  const live = p => ({ ...p, preservePlayback: true, preserveAudio: true });
  M.register(
    'violin-fourier',
    '小提琴聲：傅立葉分析與合成',
    '聲音',
    'violin-fourier',
    [
      P('frequency', '指定基頻 f₀（錄音請配合音高）', 100, 1000, 1, 440, 'Hz'),
      P('start', '錄音分析窗起點', 0, 30, 0.05, 0.2, 's'),
      P('window', '錄音分析窗長度', 40, 250, 10, 100, 'ms'),
      live(P('volume', '合成振幅', 0, 100, 1, 70, '%')),
      ...Array.from({ length: N }, (_, j) => [
        live(P('on' + (j + 1), '第' + (j + 1) + '分量：0關／1開', 0, 1, 1, 1)),
        live(P('h' + (j + 1), '第' + (j + 1) + '分量振幅倍率', 0, 2, 0.05, 1))
      ]).flat(),
      { ...P('components', '顯示各個頻率分量', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('fundamental', '指定基頻', 'Hz'),
      metric('rms', '合成訊號 RMS', ''),
      metric('residual', '錄音未擬合 RMS 比例', '%')
    ],
    'u(τ)=Σ[aₙcos(2πnf₀τ)+bₙsin(2πnf₀τ)]，Aₙ=√(aₙ²+bₙ²)',
    '預設為明示係數的「小提琴感示意合成音」，不是小提琴錄音。可匯入自己的小提琴音檔，在指定時間窗以 Hann 加權最小平方法同時擬合 DC 與 12 個整數諧波；基頻需手動指定，這不是完整 FFT，也不包含非整數部分音、弓噪、起音及時變頻率。殘差比例是所選窗未由此諧波模型擬合的訊號 RMS 比，不代表樂器辨識。圖上與聲音使用相同係數、相位及勾選倍率，並以原始係數絕對振幅和固定歸一避免削波；關閉分量不會重新放大其餘分量。圖形慢放 1000 倍，聲音維持真實 Hz。多聲道先取平均，左右反相訊號可能抵銷；分析窗起點超過錄音時自動移到最後完整窗。音檔只在本機記憶體解碼，不上傳；聆聽為週期性重建訊號，不是原始錄音。',
    [
      '先預測：只留下第 1 分量時，波形與聲音會變成什麼樣子？關掉其他分量播放，再逐一打開，比較波形與 RMS。',
      '相同基頻，改變各泛音振幅為何會改變音色？',
      '錄音的殘差可能來自哪些非週期特徵？'
    ],
    p => {
      let fit,
        source = '示意小提琴音色（非錄音）',
        error = '';
      if (data.recording) {
        try {
          const r = data.recording;
          const key = [p.frequency, p.start, p.window].join('/');
          if (cachedRecording !== r || cachedKey !== key) {
            cachedFit = analyze(r.samples, r.rate, p.frequency, p.start, p.window / 1000);
            cachedRecording = r;
            cachedKey = key;
          }
          fit = cachedFit;
          source = '本機錄音：' + r.name;
        } catch (e) {
          error = e.message;
          source = '分析失敗：' + error;
        }
      }
      const rawReal = fit?.real || [0, ...demo.map((a, i) => a * Math.cos(phases[i]))],
        rawImag = fit?.imag || [0, ...demo.map((a, i) => a * Math.sin(phases[i]))];
      if (error) {
        rawReal.fill(0);
        rawImag.fill(0);
      }
      const norm = Math.max(1e-12, 2 * rawReal.reduce((s, v, n) => s + Math.hypot(v, rawImag[n] || 0), 0)),
        real = rawReal.map((v, n) => (n ? (v / norm) * p['on' + n] * p['h' + n] : 0)),
        imag = rawImag.map((v, n) => (n ? (v / norm) * p['on' + n] * p['h' + n] : 0)),
        gain = p.volume / 100,
        f = p.frequency;
      const component = (n, tau) =>
          gain * (real[n] * Math.cos(TAU * n * f * tau) + imag[n] * Math.sin(TAU * n * f * tau)),
        sum = tau => {
          let v = 0;
          for (let n = 1; n <= N; n++) v += component(n, tau);
          return v;
        },
        partials = Array.from({ length: N }, (_, j) => ({
          n: j + 1,
          frequency: (j + 1) * f,
          rawAmplitude: Math.hypot(rawReal[j + 1], rawImag[j + 1]),
          amplitude: gain * Math.hypot(real[j + 1], imag[j + 1])
        })),
        rms = Math.sqrt(partials.reduce((s, q) => s + (q.amplitude * q.amplitude) / 2, 0));
      return trajectory(
        12 / f,
        t => ({
          x: 0,
          y: 0,
          z: 0,
          fundamental: f,
          rms,
          residual: 100 * (fit?.residual || 0),
          waveTime: t,
          signal: sum(t),
          plotCursor: 0
        }),
        {
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          minimumSceneScale: 16,
          bounds: { min: [-8.5, -1.2, -0.5], max: [8.5, 15, 2] },
          playbackScale: 0.001,
          source,
          fit,
          error,
          real,
          imag,
          partials,
          component,
          sum,
          window: 2 / f,
          audio: () => ({ type: 'harmonics', frequency: f, gain, real, imag }),
          positionPlot: {
            dynamic: true,
            min: 0,
            max: 2 / f,
            key: 'plotCursor',
            label: '時間窗 τ',
            unit: 's',
            title: '十二個諧波合成波形',
            yUnit: '訊號',
            series: [{ label: '合成訊號', color: '#dfb36d', value: (tau, s) => sum(s.waveTime + tau) }]
          },
          scaleNote: '前排合成，後排 12 個部分音與振幅譜；第三軸只分層展示。',
          endLabel: '十二個基頻週期觀察完成'
        }
      );
    },
    'models/violin-fourier.js'
  );
  M.defs.find(d => d.id === 'violin-fourier').defaultPlotMode = 'position';
  M.defs.find(d => d.id === 'violin-fourier').initialView = { yaw: -0.08, pitch: 0.1 };
  M.helpers.near('violin-fourier', { yaw: -0.08, pitch: 0.08 }, () => ({
    bounds: { min: [-14.8, -0.6, -0.5], max: [8.5, 15.2, 0.8] }
  }));
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
