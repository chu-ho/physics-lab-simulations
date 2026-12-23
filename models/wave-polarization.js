/* A controlled rotation of displacement direction, not scattering at a material interface. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'wave-polarization',
    '橫波變縱波：振動方向轉換',
    '波動',
    'wave-polarization',
    [
      { ...P('angle', '振動方向：0橫向／90縱向', 0, 90, 5, 0, '°'), preservePlayback: true },
      P('mode', '0行波／1全體同相SHM', 0, 1, 1, 0),
      P('A', '質點振幅', 0.05, 0.2, 0.01, 0.15, 'm'),
      P('lambda', '波長', 2, 6, 0.5, 4, 'm'),
      P('c', '相速度大小', 1, 4, 0.25, 2, 'm/s'),
      P('reverse', '傳播方向：0右／1左', 0, 1, 1, 0),
      P('phase', '初相位', 0, 360, 15, 0, '°'),
      P('track', '追蹤質點平衡x位置', -5, 5, 0.25, 0, 'm'),
      { ...P('rows', '顯示多排粒子', 0, 1, 1, 1), visual: true },
      { ...P('showShm', '顯示追蹤點SHM圓投影', 0, 1, 1, 0), visual: true }
    ],
    [
      metric('displacement', '沿振動方向位移', 'm'),
      metric('frequency', '振動頻率', 'Hz'),
      metric('particleSpeed', '追蹤質點速率', 'm/s')
    ],
    'r(X,t)=R+e A sin(kX−sωt+φ)，e=(sinθ,cosθ,0)；θ=0橫波、θ=90°縱波',
    '本題是同一解析行波的質點位移方向連續轉換，用來比較橫向／縱向運動；並非同一真實介質中發生的自發模式轉換，也不是轉動相機造成的效果。每排粒子平衡位置固定、相位只依X變化，波沿±x傳播，質點沿e往返；中間角度同時有縱、橫分量。SHM模式移除空間相位差，全體同相振動，c與λ只用來設定頻率c/λ，沒有可辨認的行波方向。轉換角度改變向量分量，但保留目前時間／播放狀態，不把它誤標為不改物理數據的純視覺開關；其餘參數調整依既有操作重設。忽略耗散與非線性，粒子大小只是圖示，不計硬球碰撞；參數範圍使映射X→x保持順序。合力按1kg示意質點的解析加速度，不額外疊加重力。SHM圓及其投影為幾何輔助，非另一顆實際受力粒子。',
    [
      '先預測：把振動方向由 0° 轉到 90°，波前進的方向會跟著轉嗎？慢慢調整並播放，比較質點振動與波前進的方向。',
      '波的相速度與質點的瞬時速度有何不同？全體同相SHM與行波的空間相位如何比較？'
    ],
    p => {
      const theta = (p.angle * Math.PI) / 180,
        e = [Math.sin(theta), Math.cos(theta), 0],
        k = (2 * Math.PI) / p.lambda,
        w = k * p.c,
        phi = (p.phase * Math.PI) / 180,
        s = p.reverse ? -1 : 1,
        base = 2;
      const field = (X, t) => {
        const a = (p.mode === 0 ? k * X : 0) - s * w * t + phi,
          q = M.Waves.harmonic(p.mode === 0 ? X + phi / k : phi / k, s * t, p.A, p.lambda, p.c);
        return {
          u: q.u,
          ut: s * q.ut,
          utt: q.utt,
          ux: p.mode === 0 ? q.ux : 0,
          uxx: p.mode === 0 ? q.uxx : 0,
          phase: a
        };
      };
      return trajectory(
        (4 * p.lambda) / p.c,
        t => {
          const q = field(p.track, t),
            particles = [];
          for (let row = -2; row <= 2; row++)
            for (let i = 0; i <= 64; i++) {
              const X = -6 + (12 * i) / 64,
                a = field(X, t);
              particles.push({
                x: X + e[0] * a.u,
                y: base + e[1] * a.u,
                z: row * 0.7,
                referenceX: X,
                displacement: a.u
              });
            }
          return {
            x: p.track + e[0] * q.u,
            y: base + e[1] * q.u,
            z: 0,
            vx: e[0] * q.ut,
            vy: e[1] * q.ut,
            fx: e[0] * q.utt,
            fy: e[1] * q.utt,
            referenceX: p.track,
            displacement: q.u,
            frequency: w / (2 * Math.PI),
            particleSpeed: Math.abs(q.ut),
            velocityAlong: q.ut,
            accelerationAlong: q.utt,
            longitudinalDisplacement: e[0] * q.u,
            transverseDisplacement: e[1] * q.u,
            phase: q.phase,
            phaseVelocity: p.mode === 0 ? s * p.c : 0,
            compressionRatio: 1 / (1 + e[0] * q.ux),
            particles
          };
        },
        {
          field,
          e,
          base,
          omega: w,
          period: p.lambda / p.c,
          events: [{ t: 0, label: '0°橫向 → 90°縱向；轉換角度保留時間' }],
          bounds: { min: [-6.5, 0, -2], max: [6.5, 5, 2] },
          scaleNote:
            '質點、速度及加速度皆依同一振動方向計算；轉換角度保留物理時間。多排粒子與圓投影僅輔助比較，圖示球半徑不代表碰撞。',
          endLabel: '四個週期觀察結束'
        }
      );
    },
    'models/wave-polarization.js'
  );
  M.defs.find(d => d.id === 'wave-polarization').plotMetrics = [
    metric('velocityAlong', '沿振動方向速度', 'm/s'),
    metric('accelerationAlong', '沿振動方向加速度', 'm/s²'),
    metric('longitudinalDisplacement', '縱向位移分量', 'm'),
    metric('transverseDisplacement', '橫向位移分量', 'm'),
    metric('compressionRatio', '粒子線密度／平衡值', ''),
    metric('phaseVelocity', '有號相速度（SHM為0）', 'm/s')
  ];
  M.helpers.near(
    'wave-polarization',
    { yaw: -0.3, pitch: 0.24 },
    (p, sim) => {
      const stretch = Math.min(2.5, (0.8 * p.lambda) / (2 * Math.PI * p.A));
      return {
        stretch,
        displayPoint: s => [
          s.referenceX + sim.e[0] * s.displacement * stretch,
          sim.base + sim.e[1] * s.displacement * stretch,
          0
        ],
        bounds: { min: [-6.6, 0.6, -1.8], max: [6.6, 7.2, 1.8] }
      };
    },
    '角度設成 90° 時，粒子排出疏與密。這時標記質點的位移—時間圖和 0° 時有沒有不同？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
