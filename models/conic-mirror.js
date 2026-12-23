(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'conic-mirror',
    '曲面鏡反射與焦點性質',
    '幾何光學',
    'conic-mirror',
    [
      P('shape', '鏡形：0球面／1拋物／2橢圓／3雙曲', 0, 3, 1, 1),
      P('size', '曲面尺度', 2, 6, 0.1, 4, 'm'),
      P('aperture', '口徑／橫向尺度', 10, 90, 1, 60, '%'),
      P('light', '光源：0依鏡形示範／1平行／2點光源', 0, 2, 1, 0),
      P('offsetX', '點光源焦點水平偏移', -0.5, 0.5, 0.05, 0, '倍尺度'),
      P('offsetY', '點光源垂直偏移', -0.5, 0.5, 0.05, 0, '倍尺度'),
      P('tilt', '平行光傾角', -20, 20, 1, 0, '°'),
      P('reflections', '最多反射次數', 1, 12, 1, 1),
      { ...P('extensions', '顯示反向延長線', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('rayCount', '有效反射光線數', ''),
      metric('focusX', '參考焦點x', 'm'),
      metric('axisSpread', '軸交點標準差', 'm')
    ],
    'd反射 = d入射 − 2(d入射·n̂)n̂；法線由曲線梯度計算',
    '使用四種曲面的精確二維子午截面與局部法線，無近軸近似；可設定最多1至12次反射；每次由精確曲線交點及法線續算，離開有限弧後直線傳播；達到上限但仍將再次撞鏡時，畫到下一交點停止，不穿越鏡面。球面平行光顯示球面像差，R/2只作近軸參考；拋物面平行對稱軸的光線交於焦點；橢圓由一焦點出發經反射通過另一焦點；雙曲面由左焦點出發的反射線，其反向延長通過右焦點。預設光源依鏡形選擇，亦可改為平行／偏移點光源。曲面只取右側有限弧，拒絕先碰到其他弧段的遮蔽光路。軸交點標準差只取第一次反射，描述非軸向反射線與對稱軸的交點分散，並非一般離軸成像品質。顯示於3D空間的垂直截面，未模擬完整旋轉面、衍射及反射能量損失；動畫光點只為光路示意。',
    [
      '先預測：球面鏡與拋物面鏡，哪一個能把平行光聚在一點？光源設成平行並切換鏡形，比較軸交點標準差，再縮小口徑。',
      '移開橢圓焦點的點光源後，反射線還會通過另一焦點嗎？'
    ],
    p => {
      const S = p.size,
        a = p.shape === 3 ? S / 2 : S,
        b = p.shape === 3 ? S / 2 : 0.75 * S,
        f = S / 3,
        c = Math.sqrt(p.shape === 3 ? a * a + b * b : a * a - b * b),
        sourceFocus = p.shape === 2 ? -a - c : p.shape === 3 ? -a - c : p.shape === 0 ? -S / 2 : -f,
        focusX = p.shape === 2 ? -a + c : p.shape === 3 ? -a + c : p.shape === 0 ? -S / 2 : -f;
      const maxY = ((p.shape === 0 ? S : p.shape === 1 ? S : b) * p.aperture) / 100;
      function surface(y) {
        return p.shape === 0
          ? -S + Math.sqrt(S * S - y * y)
          : p.shape === 1
            ? (-y * y) / (4 * f)
            : p.shape === 2
              ? -a + a * Math.sqrt(1 - (y * y) / (b * b))
              : a * Math.sqrt(1 + (y * y) / (b * b)) - a;
      }
      function gradient(x, y) {
        return p.shape === 0
          ? [x + S, y]
          : p.shape === 1
            ? [1, y / (2 * f)]
            : [(x + a) / (a * a), ((p.shape === 3 ? -1 : 1) * y) / (b * b)];
      }
      const parallel = p.light === 1 || (p.light === 0 && p.shape < 2),
        source = [sourceFocus + p.offsetX * S, p.offsetY * S],
        angle = (p.tilt * Math.PI) / 180,
        d = [Math.cos(angle), Math.sin(angle)],
        norm = v => {
          const n = Math.hypot(...v);
          return v.map(x => x / n);
        };
      function roots(start, dir) {
        const [x, y] = start,
          [dx, dy] = dir;
        let A, B, C;
        if (p.shape === 1) {
          A = (dy * dy) / (4 * f);
          B = dx + (y * dy) / (2 * f);
          C = x + (y * y) / (4 * f);
        } else {
          const aa = p.shape === 0 ? S : a,
            bb = p.shape === 0 ? S : b,
            cx = p.shape === 0 ? S : a,
            sgn = p.shape === 3 ? -1 : 1;
          A = (dx * dx) / (aa * aa) + (sgn * dy * dy) / (bb * bb);
          B = 2 * (((x + cx) * dx) / (aa * aa) + (sgn * y * dy) / (bb * bb));
          C = (x + cx) ** 2 / (aa * aa) + (sgn * y * y) / (bb * bb) - 1;
        }
        if (Math.abs(A) < 1e-12) return Math.abs(B) < 1e-12 ? [] : [-C / B];
        const disc = B * B - 4 * A * C;
        if (disc < 0) return [];
        return [(-B - Math.sqrt(disc)) / (2 * A), (-B + Math.sqrt(disc)) / (2 * A)];
      }
      function nextHit(origin, dir) {
        const candidates = roots(origin, dir)
          .filter(t => t > 1e-7)
          .sort((a, b) => a - b);
        for (const t of candidates) {
          const point = origin.map((x, k) => x + t * dir[k]);
          if (Math.abs(point[1]) <= maxY + 1e-8 && Math.abs(point[0] - surface(point[1])) < 1e-6) return point;
        }
        return null;
      }
      const rays = [];
      for (let j = 0; j < 25; j++) {
        const y = -maxY + (2 * maxY * j) / 24,
          hit = [surface(y), y],
          start = parallel ? hit.map((x, k) => x - 3 * S * d[k]) : source,
          delta = hit.map((x, k) => x - start[k]),
          distance = Math.hypot(...delta);
        if (distance < 1e-8) continue;
        const incoming = norm(delta);
        const blocked = roots(start, incoming).some(t => {
          if (t <= 1e-7 || t >= distance - 1e-7) return false;
          const x = start[0] + incoming[0] * t,
            yy = start[1] + incoming[1] * t;
          return Math.abs(yy) <= maxY + 1e-8 && Math.abs(x - surface(yy)) < 1e-6;
        });
        if (blocked) continue;
        const normal = norm(gradient(...hit)),
          dot = incoming[0] * normal[0] + incoming[1] * normal[1],
          outgoing = incoming.map((x, k) => x - 2 * dot * normal[k]),
          axis = Math.abs(outgoing[1]) > 1e-9 ? hit[0] - (hit[1] * outgoing[0]) / outgoing[1] : null;
        const bounces = [{ hit, incoming, normal, outgoing }];
        let next = nextHit(hit, outgoing);
        while (next && bounces.length < p.reflections) {
          const previous = bounces.at(-1),
            inc = previous.outgoing,
            n = norm(gradient(...next)),
            dn = inc[0] * n[0] + inc[1] * n[1],
            out = inc.map((x, k) => x - 2 * dn * n[k]);
          bounces.push({ hit: next, incoming: inc, normal: n, outgoing: out });
          next = nextHit(next, out);
        }
        rays.push({ start, hit, incoming, normal, outgoing, axis, bounces, limitHit: next, capped: !!next });
      }
      const axes = rays.map(q => q.axis).filter(Number.isFinite),
        mean = axes.length ? axes.reduce((a, b) => a + b, 0) / axes.length : 0,
        axisSpread = axes.length ? Math.sqrt(axes.reduce((v, x) => v + (x - mean) ** 2, 0) / axes.length) : 0;
      const xMin = Math.min(-2 * S, source[0] - 0.2),
        xMax = Math.max(S / 2, surface(maxY) + 0.2),
        height = 2 * maxY + 1;
      return trajectory(
        4,
        t => ({
          x: 0,
          y: height / 2,
          z: 0,
          rayCount: rays.length,
          cappedCount: rays.filter(q => q.capped).length,
          maxBounces: Math.max(0, ...rays.map(q => q.bounces.length)),
          focusX,
          axisSpread,
          phase: t / 4
        }),
        {
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          rays,
          surface,
          source,
          parallel,
          focusX,
          sourceFocus,
          maxY,
          height,
          bounds: {
            min: [xMin, Math.min(0, height / 2 + source[1] - 0.2), -0.5],
            max: [xMax, Math.max(height + 1, height / 2 + source[1] + 0.4), 0.5]
          },
          scaleNote: '精確曲線的子午截面；最多12次反射與示意光點；達上限的光線停在下一交點，時間非真實光速。',
          endLabel: '曲面反射示意完成'
        }
      );
    },
    'models/conic-mirror.js'
  );
  M.helpers.near(
    'conic-mirror',
    { yaw: -0.2, pitch: 0.12 },
    (p, sim) => {
      const boardX = sim.bounds.max[0] + 0.15 * p.size,
        boardW = 1.55 * p.size,
        cy = sim.height / 2,
        boardY = cy - 0.5 * p.size;
      return {
        clip: sim.bounds,
        crossings: sim.rays.filter(q => Number.isFinite(q.axis)).map(q => [q.hit[1], q.axis]),
        boardX,
        boardY,
        boardW,
        dragHandles: sim.parallel
          ? []
          : [
              {
                hit: [sim.source[0], cy + sim.source[1], 0],
                plane: { point: [0, 0, 0], normal: [0, 0, 1] },
                toParams: q => ({ offsetX: (q[0] - sim.sourceFocus) / p.size, offsetY: (q[1] - cy) / p.size })
              }
            ],
        bounds: {
          min: [sim.bounds.min[0], Math.min(0, sim.bounds.min[1]), -0.3],
          max: [boardX + boardW + 0.1, Math.max(sim.height, boardY + 0.75 * boardW), 0.3]
        }
      };
    },
    '光源設成平行光，鏡形切到球面：右圖兩端（照在鏡面邊緣的光）越過主軸的位置，比中間的光更靠近鏡面還是更遠？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
