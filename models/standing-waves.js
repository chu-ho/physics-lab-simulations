/* Exact superposition on an unbounded ideal string; no artificial end reflections. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'standing-waves',
    '駐波的產生與波的疊加',
    '波動',
    'standing-waves',
    [
      P('mode', '0脈衝疊加／1建設干涉／2破壞干涉／3駐波', 0, 3, 1, 3),
      P('A', '右行波振幅', 0.1, 0.6, 0.05, 0.3, 'm'),
      P('ratio', '左行波振幅／右行波', 0.25, 1, 0.05, 1),
      P('lambda', '波長／脈衝寬度參數', 2, 6, 0.5, 4, 'm'),
      P('c', '波速', 1, 4, 0.25, 2, 'm/s'),
      P('phase', '駐波左行波初相位', 0, 360, 15, 0, '°'),
      P('track', '追蹤質點平衡位置', -6, 6, 0.25, 1, 'm'),
      { ...P('components', '顯示兩個行波', 0, 1, 1, 1), visual: true },
      { ...P('markers', '顯示波節／波腹', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('displacement', '追蹤點位移', 'm'),
      metric('frequency', '週期波頻率', 'Hz'),
      metric('envelope', '追蹤點振幅包絡', 'm')
    ],
    'u=A sin(kx−ωt)+B sin(kx+ωt+φ)；A=B時 u=2A sin(kx+φ/2)cos(ωt+φ/2)',
    '無限長、均勻、理想線性繩的兩個反向行波；畫面邊緣沒有反射。前三模式用半寬λ/3的平滑cos⁴脈衝，初始中心在±4m，λ只控制寬度，頻率讀值為0。模式0、1為同向位移脈衝，模式2為反向位移脈衝；模式0可用振幅比探索不等振幅，模式1/2亦保留相同拉桿。模式3才使用相位拉桿。振幅相等時形成有永久波節的駐波；不等振幅只有振幅極小點，不標成波節。上兩列分別顯示行波，下列顯示同一條繩的位移和，列間高度只為比較。追蹤質點合力用1kg示意質量乘解析加速度，並非有限質量珠子的實際離散鏈。',
    [
      '先預測：左行波振幅只有右行波的一半時，波節還會完全靜止嗎？振幅比設成 1 與 0.5，把追蹤質點放在位移最小處，比較振幅包絡。',
      '兩脈衝重疊後，是否仍以原速度通過彼此？'
    ],
    p => {
      const k = (2 * Math.PI) / p.lambda,
        w = k * p.c,
        phi = (p.phase * Math.PI) / 180,
        B = p.A * p.ratio,
        width = p.lambda / 3,
        base = 1.5;
      const field = (x, t) => {
        let a, b;
        if (p.mode === 3) {
          const u = k * x - w * t,
            v = k * x + w * t + phi;
          a = {
            u: p.A * Math.sin(u),
            ut: -p.A * w * Math.cos(u),
            utt: -p.A * w * w * Math.sin(u),
            ux: p.A * k * Math.cos(u),
            uxx: -p.A * k * k * Math.sin(u)
          };
          b = {
            u: B * Math.sin(v),
            ut: B * w * Math.cos(v),
            utt: -B * w * w * Math.sin(v),
            ux: B * k * Math.cos(v),
            uxx: -B * k * k * Math.sin(v)
          };
        } else {
          const l = M.Waves.pulse(x + 4 - p.c * t, p.A, width),
            r = M.Waves.pulse(x - 4 + p.c * t, p.mode === 2 ? -B : B, width);
          a = { u: l.u, ut: -p.c * l.d1, utt: p.c * p.c * l.d2, ux: l.d1, uxx: l.d2 };
          b = { u: r.u, ut: p.c * r.d1, utt: p.c * p.c * r.d2, ux: r.d1, uxx: r.d2 };
        }
        return {
          u: a.u + b.u,
          ut: a.ut + b.ut,
          utt: a.utt + b.utt,
          ux: a.ux + b.ux,
          uxx: a.uxx + b.uxx,
          right: a.u,
          left: b.u,
          envelope:
            p.mode === 3 ? Math.sqrt(Math.max(0, p.A * p.A + B * B - 2 * p.A * B * Math.cos(2 * k * x + phi))) : 0
        };
      };
      const nodes = [],
        antinodes = [],
        minima = [];
      if (p.mode === 3)
        for (let n = -20; n <= 20; n++) {
          const x = (n * Math.PI - phi / 2) / k,
            y = ((n + 0.5) * Math.PI - phi / 2) / k;
          if (x >= -7 && x <= 7) (Math.abs(p.ratio - 1) < 1e-10 ? nodes : minima).push(x);
          if (y >= -7 && y <= 7) antinodes.push(y);
        }
      return trajectory(
        p.mode === 3 ? (4 * p.lambda) / p.c : (12 + width) / p.c,
        t => {
          const q = field(p.track, t);
          return {
            x: p.track,
            y: base + q.u,
            z: 0,
            vx: 0,
            vy: q.ut,
            fx: 0,
            fy: q.utt,
            displacement: q.u,
            frequency: p.mode === 3 ? p.c / p.lambda : 0,
            envelope: q.envelope,
            right: q.right,
            left: q.left,
            particleAcceleration: q.utt,
            meanFlux: p.mode === 3 ? 0.5 * p.c * w * w * (p.A * p.A - B * B) : 0
          };
        },
        {
          field,
          base,
          nodes,
          antinodes,
          minima,
          hidePrimary: false,
          bounds: { min: [-7.5, 0, -1], max: [7.5, 7.5, 1] },
          events:
            p.mode === 3
              ? [{ t: 0, label: p.ratio === 1 ? '等幅反向行波：永久波節' : '不等振幅：只有極小點，仍有淨能流' }]
              : [{ t: 4 / p.c, label: p.mode === 2 ? '兩脈衝中心重合：反向疊加' : '兩脈衝中心重合：同向疊加' }],
          endLabel: '觀察結束；顯示窗邊緣不設反射'
        }
      );
    },
    'models/standing-waves.js'
  );
  M.defs.find(d => d.id === 'standing-waves').plotMetrics = [
    metric('right', '右行波位移', 'm'),
    metric('left', '左行波位移', 'm'),
    metric('particleAcceleration', '質點加速度', 'm/s²'),
    metric('meanFlux', '週期平均能流（μ=1kg/m）', 'W')
  ];
  M.helpers.near(
    'standing-waves',
    { yaw: -0.12, pitch: 0.1 },
    (p, sim) => {
      const stretch = Math.min(3, 0.95 / (p.A * (1 + p.ratio)));
      return {
        stretch,
        displayPoint: s => [s.x, sim.base + stretch * (s.y - sim.base), s.z],
        scaleNote: '上下位移統一放大顯示；讀值與 CSV 仍採 SI。',
        bounds: { min: [-8.6, 0, -1], max: [7.6, sim.base + (p.components ? 6.2 : 2.1), 1] }
      };
    },
    '把標記點拖到某個「節」：右行與左行的位移各是多少？為什麼加起來一直是 0？相鄰兩節相距幾分之幾個波長？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
