(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  function harmonicCoefficients(mode, A, phase) {
    return mode === 1
      ? [A * Math.cos(phase), A * Math.sin(phase)]
      : mode === 3
        ? [-A * Math.sin(phase), A * Math.cos(phase)]
        : [0, 0];
  }
  M.register(
    'dancing-image',
    '成像之舞：物體與透鏡的運動',
    '幾何光學',
    'dancing-image',
    [
      P('concave', '透鏡：0凸／1凹', 0, 1, 1, 0),
      P('u0', '基準物距', 0.5, 8, 0.1, 4, 'm'),
      P('f', '焦距絕對值', 0.5, 3, 0.1, 1.5, 'm'),
      P('objectMode', '物體：0固定／1簡諧／2等速／3圓周', 0, 3, 1, 1),
      P('objectA', '物體振幅／半徑', 0, 2, 0.1, 0.6, 'm'),
      P('objectV', '物體等速速度', -0.8, 0.8, 0.1, 0.2, 'm/s'),
      P('objectPhase', '物體初相位', 0, 360, 5, 0, '°'),
      P('lensMode', '透鏡：0固定／1簡諧／2等速／3圓周', 0, 3, 1, 0),
      P('lensA', '透鏡振幅／半徑', 0, 2, 0.1, 0.6, 'm'),
      P('lensV', '透鏡等速速度', -0.8, 0.8, 0.1, 0.2, 'm/s'),
      P('lensPhase', '透鏡初相位', 0, 360, 5, 90, '°'),
      P('period', '簡諧／圓周週期', 2, 8, 0.5, 4, 's'),
      P('T', '觀察時間', 2, 12, 0.5, 8, 's'),
      { ...P('rays', '顯示特殊光線', 0, 1, 1, 0), visual: true },
      { ...P('tracks', '顯示像軌跡', 0, 1, 1, 1), visual: true },
      { ...P('image', '顯示成像', 0, 1, 1, 1), visual: true },
      { ...P('conjugate', '顯示共軛透鏡位置', 0, 1, 1, 0), visual: true }
    ],
    [
      metric('u', '目前物距', 'm'),
      metric('objectVelocity', '物體水平速度', 'm/s'),
      metric('lensVelocity', '透鏡水平速度', 'm/s')
    ],
    'I=L+fu/(u−f)，u=L−O；v像=v鏡−f²(v鏡−v物)/(u−f)²',
    '近軸薄透鏡，物體與透鏡可各自固定、簡諧、等速或在子午面圓周平移。u=L−O，像的速度／加速度由成像關係解析微分，包含透鏡本身移動；圓周時亦計算偏軸物高。物距到0.05m時終止，避免物體穿過薄元件而超出本題正物距定義；起始位置已不合法則不播放。正焦點處像沒有有限位置、速度或加速度，CSV留空、速度圖斷線，不用有限大數冒充無限遠。有限近焦點仍保留實際數值，超出觀察窗只以文字列出。像軌跡不跨越焦點或視窗外連線。共軛位置只對正物距、正像距顯示：交換u與v的第二透鏡仍連接同一物像點。圓周的透鏡只平移、不轉動。圖形光線為構圖，非精確曲面或光速模擬。',
    [
      '先預測：物體等速靠近透鏡時，像也會等速移動嗎？把物體設成等速、透鏡固定，播放並比較物體與像移動的快慢。',
      '物體固定、透鏡向右時，像會在哪個物距反轉方向？'
    ],
    p => {
      const w = (2 * Math.PI) / p.period,
        f = p.concave ? -p.f : p.f,
        op = (p.objectPhase * Math.PI) / 180,
        lp = (p.lensPhase * Math.PI) / 180,
        oc = harmonicCoefficients(p.objectMode, p.objectA, op),
        lc = harmonicCoefficients(p.lensMode, p.lensA, lp),
        A = lc[0] - oc[0],
        B = lc[1] - oc[1],
        linear = (p.lensMode === 2 ? p.lensV : 0) - (p.objectMode === 2 ? p.objectV : 0),
        u = t => p.u0 + linear * t + A * Math.sin(w * t) + B * Math.cos(w * t);
      function roots(target, T) {
        const critical = [0, T],
          R = Math.hypot(A, B);
        if (R > 1e-12 && Math.abs(linear / (w * R)) <= 1) {
          const a = Math.acos(-linear / (w * R)),
            delta = Math.atan2(B, A);
          for (let k = -1; k <= Math.ceil(T / p.period) + 1; k++)
            for (const sign of [-1, 1]) {
              const t = (sign * a - delta + 2 * Math.PI * k) / w;
              if (t > 0 && t < T) critical.push(t);
            }
        }
        critical.sort((a, b) => a - b);
        const found = [];
        for (let j = 0; j < critical.length; j++) {
          const t = critical[j],
            v = u(t) - target;
          if (Math.abs(v) < 1e-10) found.push(t);
          if (j && v * (u(critical[j - 1]) - target) < 0) {
            let lo = critical[j - 1],
              hi = t,
              fl = u(lo) - target;
            for (let k = 0; k < 60; k++) {
              const mid = (lo + hi) / 2;
              if ((u(mid) - target) * fl > 0) lo = mid;
              else hi = mid;
            }
            found.push((lo + hi) / 2);
          }
        }
        return found.sort((a, b) => a - b).filter((t, j, a) => !j || t - a[j - 1] > 1e-7);
      }
      const validStart = u(0) > 0.05,
        duration = validStart ? Math.min(p.T, ...roots(0.05, p.T).filter(t => t > 1e-8)) : 0,
        focusTimes = f > 0 ? roots(f, duration) : [];
      function motion(mode, amp, v, phase, t) {
        const a = w * t + phase;
        if (mode === 1)
          return {
            x: amp * Math.sin(a),
            y: 0,
            vx: amp * w * Math.cos(a),
            vy: 0,
            ax: -amp * w * w * Math.sin(a),
            ay: 0
          };
        if (mode === 2) return { x: v * t, y: 0, vx: v, vy: 0, ax: 0, ay: 0 };
        if (mode === 3)
          return {
            x: amp * Math.cos(a),
            y: amp * Math.sin(a),
            vx: -amp * w * Math.sin(a),
            vy: amp * w * Math.cos(a),
            ax: -amp * w * w * Math.cos(a),
            ay: -amp * w * w * Math.sin(a)
          };
        return { x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0 };
      }
      function optics(t) {
        const om = motion(p.objectMode, p.objectA, p.objectV, op, t),
          lm = motion(p.lensMode, p.lensA, p.lensV, lp, t),
          O = -p.u0 + om.x,
          L = lm.x,
          oy = 0.8 + om.y,
          ly = lm.y,
          U = L - O,
          du = lm.vx - om.vx,
          ddu = lm.ax - om.ax,
          valid = U >= 0.05 - 1e-9,
          focus = valid && Math.abs(U - f) < 1e-10;
        let image = null;
        if (valid && !focus) {
          const solved = M.ParaxialOptics.solve(p.concave ? 1 : 0, U, p.f, oy - ly),
            im = solved.image;
          if (im) {
            const den = U - f,
              m = -f / den,
              md = (f * du) / den ** 2,
              mdd = (f * ddu) / den ** 2 - (2 * f * du * du) / den ** 3;
            image = {
              x: L + im.distance,
              y: ly + m * (oy - ly),
              baseY: ly + m * (om.y - ly),
              vx: lm.vx - (f * f * du) / den ** 2,
              vy: lm.vy + md * (oy - ly) + m * (om.vy - lm.vy),
              ax: lm.ax - (f * f * ddu) / den ** 2 + (2 * f * f * du * du) / den ** 3,
              ay: lm.ay + mdd * (oy - ly) + 2 * md * (om.vy - lm.vy) + m * (om.ay - lm.ay),
              m,
              v: im.distance,
              real: im.real
            };
            if (im.real) {
              const ms = -U / im.distance;
              image.alternative = { x: O + im.distance, y: (image.y - ms * oy) / (1 - ms) };
            }
          }
        }
        return { om, lm, O, L, oy, ly, U, valid, focus, image };
      }
      const breakBetween = (a, b) => focusTimes.some(t => t > a && t <= b),
        positionPlot = {
          min: 0,
          max: duration || 1,
          key: 'clock',
          label: '時間',
          unit: 's',
          title: '物體、透鏡與像的水平速度',
          yUnit: 'm/s',
          scopeLabel: '— 全程速度比較；焦點處斷線　● 目前時刻',
          series: [
            { label: '物體', color: '#c39b59', value: t => optics(Math.min(t, duration)).om.vx },
            { label: '透鏡', color: '#659ba8', value: t => optics(Math.min(t, duration)).lm.vx },
            { label: '像', color: '#b37f9a', value: t => optics(Math.min(t, duration)).image?.vx ?? null, breakBetween }
          ]
        };
      const samples = Array.from({ length: 241 }, (_, j) => optics((duration * j) / 240)),
        imageXs = samples
          .filter(s => s.image && Math.abs(s.image.x) <= 12 && s.image.y >= -4 && s.image.y <= 4)
          .map(s => s.image.x),
        minX = Math.min(-3, ...samples.flatMap(s => [s.O - 1.5, s.L - p.f - 0.5]), ...imageXs.map(x => x - 0.8)),
        maxX = Math.max(3, ...samples.flatMap(s => [s.O + 1.5, s.L + p.f + 0.5]), ...imageXs.map(x => x + 0.8));
      return trajectory(
        duration,
        t => {
          const s = optics(t),
            im = s.image;
          return {
            x: s.O,
            y: 4 + s.oy,
            z: 0,
            vx: s.om.vx,
            vy: s.om.vy,
            u: s.U,
            objectVelocity: s.om.vx,
            lensVelocity: s.lm.vx,
            lensX: s.L,
            lensY: 4 + s.ly,
            clock: t,
            imageAvailable: im ? 1 : 0,
            atFocus: s.focus ? 1 : 0,
            imageX: im?.x ?? null,
            imageY: im ? 4 + im.y : null,
            imageVelocity: im?.vx ?? null,
            imageAcceleration: im?.ax ?? null
          };
        },
        {
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          optics,
          focusTimes,
          breakBetween,
          positionPlot,
          f,
          bounds: { min: [minX, 0, -1], max: [maxX, 8, 1] },
          events: focusTimes.map(t => ({ t, label: '物在正焦點：像在無限遠，像速度無有限值' })),
          scaleNote: '解析動態共軛；焦點處像位置／速度不定義，圖表斷線、匯出留空。',
          endLabel: !validStart
            ? '起始物距不合法：請調整振幅或基準位置'
            : duration < p.T
              ? '物距已到0.05m，停止薄元件示範'
              : '成像運動觀察完成'
        }
      );
    },
    'models/dancing-image.js'
  );
  M.defs.find(d => d.id === 'dancing-image').defaultPlotMode = 'position';
  M.helpers.near(
    'dancing-image',
    { yaw: -0.14, pitch: 0.12 },
    (p, sim) => ({
      clip: sim.bounds,
      boardX: (sim.bounds.min[0] + sim.bounds.max[0]) / 2 - 3.5,
      bounds: { min: [sim.bounds.min[0], 0.2, -0.5], max: [sim.bounds.max[0], 10, 0.5] }
    }),
    '把物體設成等速、朝透鏡移動，讓它通過焦點：圖上紫線在哪一刻斷開？斷開前後，像在透鏡的哪一側、正立還是倒立？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
