(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers,
    C = 299792458,
    sets = [null, [1, 1.5, 1, 1.5], [1.5, 1, 1.8, 1], [1, 1.3, 1.6, 2], [1.2, 1.8, 1.4, 1]];
  M.register(
    'layered-refraction',
    '多層平行介質折射',
    '幾何光學',
    'layered-refraction',
    [
      {
        ...P('preset', '教學預設：0自訂／1至4', 0, 4, 1, 4),
        setOnInput: v => (v ? Object.fromEntries(sets[v].map((n, j) => ['n' + (j + 1), n])) : {})
      },
      ...sets[4].map((n, j) => ({
        ...P('n' + (j + 1), '第' + (j + 1) + '層折射率', 1, 2.5, 0.05, n),
        setOnInput: { preset: 0 }
      })),
      P('angle', '入射角（相對法線）', 0, 80, 1, 35, '°'),
      P('position', '入射橫向位置', -3, 3, 0.1, 0, 'm'),
      { ...P('reflection', '顯示局部反射方向', 0, 1, 1, 1), visual: true },
      { ...P('transmission', '顯示折射光路', 0, 1, 1, 1), visual: true },
      { ...P('normals', '顯示法線與角度', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('currentN', '目前介質折射率', ''),
      metric('angle', '目前與法線夾角', '°'),
      metric('opticalLength', '累積光程', 'm')
    ],
    'n₁sinθ₁ = n₂sinθ₂ = 常數；n入sinθ入 > n出 時全反射',
    '四層平行均勻介質，介面x=0、1.5、3m，入射由第1層開始；採幾何光學與無色散折射率。每個介面先由Snell定律判定透射、臨界掠射或全反射，主光路沿透射前進；全反射時翻轉法向分量並向前追跡返回各層。反射開關只顯示各介面的局部反射方向，不追跡部分反射分支、振幅或Fresnel能量分配。到觀察窗邊緣時停止並明示，並非光停止。物理時間以c/n計，圖形按奈秒慢放。預設4依原站可見截圖n=1.2、1.8、1.4、1.0重建；其餘三組為本專案教學預設，不宣稱還原不可讀的Flash內部數值；不執行Flash或EXE。',
    [
      '先預測：把中間兩層的折射率加大，最後一層的折射角會變嗎？預設改成「自訂」後調整第 2、3 層，比較光在最後一層與法線的夾角。',
      '所有界面平行時，哪個量始終相同？'
    ],
    p => {
      const ns = p.preset ? sets[p.preset] : [p.n1, p.n2, p.n3, p.n4],
        bounds = { min: [-1.2, 0, -4], max: [4.2, 2.5, 12] },
        q = ns[0] * Math.sin((p.angle * Math.PI) / 180),
        segments = [],
        hits = [];
      let layer = 0,
        x = -0.8,
        z = p.position,
        sign = 1,
        time = 0,
        optical = 0,
        stop = '離開觀察窗';
      for (let j = 0; j < 12; j++) {
        const n = ns[layer],
          dz = q / n,
          dx = sign * Math.sqrt(Math.max(0, 1 - dz * dz));
        let boundary = sign > 0 ? (layer < 3 ? layer * 1.5 : null) : layer > 0 ? (layer - 1) * 1.5 : null,
          distance = boundary !== null && Math.abs(dx) > 1e-12 ? (boundary - x) / dx : Infinity,
          edgeX = (sign > 0 ? bounds.max[0] - x : bounds.min[0] - x) / dx,
          edgeZ = dz > 1e-12 ? (bounds.max[2] - z) / dz : Infinity,
          edge = Math.min(edgeX, edgeZ);
        if (!Number.isFinite(distance) || distance > edge) {
          distance = edge;
          boundary = null;
        }
        if (!Number.isFinite(distance) || distance < 0) break;
        const duration = (distance * n) / C,
          end = [x + dx * distance, z + dz * distance];
        segments.push({
          start: [x, z],
          end,
          n,
          layer,
          dx,
          dz,
          startTime: time,
          endTime: time + duration,
          opticalStart: optical
        });
        time += duration;
        optical += distance * n;
        x = end[0];
        z = end[1];
        if (boundary === null) break;
        const next = layer + sign,
          nNext = ns[next],
          ratio = q / nNext,
          tir = ratio > 1 + 1e-12,
          critical = Math.abs(ratio - 1) <= 1e-12;
        hits.push({
          point: [x, z],
          time,
          n,
          nNext,
          layer,
          next,
          dx,
          dz,
          tir,
          critical,
          angle: (Math.asin(Math.min(1, q / n)) * 180) / Math.PI
        });
        if (tir) sign = -sign;
        else if (critical) {
          const length = bounds.max[2] - z,
            duration = (length * nNext) / C;
          segments.push({
            start: [x, z],
            end: [x, bounds.max[2]],
            n: nNext,
            layer: next,
            dx: 0,
            dz: 1,
            startTime: time,
            endTime: time + duration,
            opticalStart: optical
          });
          time += duration;
          optical += length * nNext;
          stop = '臨界角：沿介面傳播至觀察窗邊緣';
          break;
        } else layer = next;
      }
      const duration = Math.max(time, 1e-12);
      return trajectory(
        duration,
        t => {
          const seg = segments.find(s => t < s.endTime) || segments.at(-1),
            dt = Math.max(0, Math.min(t - seg.startTime, seg.endTime - seg.startTime)),
            length = (dt * C) / seg.n;
          return {
            x: seg.start[0] + seg.dx * length,
            y: 0.15,
            z: seg.start[1] + seg.dz * length,
            vx: (seg.dx * C) / seg.n,
            vz: (seg.dz * C) / seg.n,
            currentN: seg.n,
            angle: (Math.asin(Math.min(1, seg.dz)) * 180) / Math.PI,
            opticalLength: seg.opticalStart + length * seg.n,
            invariant: q,
            layer: seg.layer + 1
          };
        },
        {
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          scientificNumbers: true,
          playbackScale: 1e-9,
          ns,
          segments,
          hits,
          bounds,
          events: hits.map(h => ({
            t: h.time,
            label:
              '第' + (h.layer + 1) + '→' + (h.next + 1) + '層：' + (h.tir ? '全反射' : h.critical ? '臨界掠射' : '折射')
          })),
          scaleNote: 'c/n物理光速，畫面按1奈秒／秒慢放；主光路不含部分反射分支。',
          endLabel: stop
        }
      );
    },
    'models/layered-refraction.js'
  );
  M.helpers.near(
    'layered-refraction',
    { yaw: -0.14, pitch: 0.86 },
    (p, sim) => {
      const z = sim.segments.flatMap(q => [q.start[1], q.end[1]]),
        middle = (Math.min(...z) + Math.max(...z)) / 2,
        half = Math.max(1.5, (Math.max(...z) - Math.min(...z)) / 2 + 0.5),
        pathZ = [middle - half, middle + half];
      return { pathZ, bounds: { min: [-1.3, -0.4, pathZ[0] - 0.3], max: [4.3, 1.6, pathZ[1]] } };
    },
    '把第 1 層和第 4 層的折射率設成一樣：光離開時的方向和進來時的方向有什麼關係？中間兩層怎麼改都一樣嗎？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
