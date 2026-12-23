/* Event-driven equal-mass hard spheres; numerical lengths nm and times ps, SI public state. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'ideal-gas',
    '理想氣體模型與壁面壓力',
    '熱學',
    'ideal-gas',
    [
      P('N', '粒子數', 100, 1000, 100, 100),
      P('T', '初始溫度', 50, 800, 50, 300, 'K'),
      P('amu', '粒子質量', 10, 100, 5, 40, 'u'),
      P('L', '立方箱邊長', 2, 6, 0.5, 4, 'nm'),
      P('collisions', '粒子互撞：0關／1開', 0, 1, 1, 1),
      { ...P('marks', '標示剛碰撞粒子', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('temperature', '動能定義溫度', 'K'),
      metric('pressure', '壁面衝量平均壓力', 'Pa'),
      metric('idealPressure', 'NkBT/V理想壓力', 'Pa')
    ],
    'T=2K/(3NkB)；P壁=Σ|J壁|/(6L²t)；P理想=NkBT/V',
    '立方箱內同質量粒子自由飛行，無重力；六面箱壁完全彈性反射。可開啟等質量光滑硬球互撞，無切向衝量、自轉或長程力。初始速度用固定亂數種子的三維Gaussian分量，移除整體漂移後正規化至指定溫度；有限樣本不會恰等同無限Maxwell分布。互撞開啟時半徑0.025nm，體積排除會使壓力略偏離理想值；關閉時質點可互穿、壁面採點粒子。壓力是從t=0到目前的六壁總衝量時間平均，不是瞬時連續值，短時間與有限粒子數有波動。位置／時間內部採nm、ps求事件，公開state與CSV仍為SI；1播放秒=1ps，觀察8ps。球大小為示意，標記粒子0可用共用跟隨視角追蹤。最多50000次事件，超限停於最後已解狀態。',
    [
      '先預測：粒子數加倍、溫度加倍、箱邊長加倍，壓力各變成幾倍？一次只改一項，比較壁面衝量平均壓力與理想壓力。',
      '相同溫度下改變粒子質量，速率與壓力各如何改變？'
    ],
    p => {
      const N = p.N,
        m = p.amu * 1.6605390666e-27,
        kB = 1.380649e-23,
        R = p.collisions ? 0.025 : 0,
        L = p.L,
        limit = 8,
        pos = [],
        vel = [],
        last = Array(N).fill(0),
        version = Array(N).fill(0),
        tracks = [],
        log = [],
        wallLog = [{ t: 0, impulse: 0, wall: 0, pairs: 0 }],
        heap = [];
      let seed = 125914,
        ncells = Math.ceil(Math.cbrt(N)),
        cells = ncells ** 3,
        stride = 37;
      const gcd = (a, b) => (b ? gcd(b, a % b) : a);
      while (gcd(stride, cells) !== 1) stride++;
      const random = () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          return (seed + 0.5) / 4294967296;
        },
        normal = () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
      for (let i = 0; i < N; i++) {
        const j = (i * stride) % cells,
          space = (L - 2 * R) / ncells;
        pos.push([
          R + ((j % ncells) + 0.5) * space,
          R + ((Math.floor(j / ncells) % ncells) + 0.5) * space,
          R + (Math.floor(j / (ncells * ncells)) + 0.5) * space
        ]);
        vel.push([normal(), normal(), normal()]);
      }
      const means = [0, 1, 2].map(j => vel.reduce((s, v) => s + v[j], 0) / N);
      let vv = 0;
      for (const v of vel)
        for (let j = 0; j < 3; j++) {
          v[j] -= means[j];
          vv += v[j] * v[j];
        }
      const factor = Math.sqrt((3 * N * kB * p.T) / (m * vv)) * 0.001;
      for (const v of vel) for (let j = 0; j < 3; j++) v[j] *= factor;
      const snapshot = (i, t, type = 0) => ({ t, p: pos[i].slice(), v: vel[i].slice(), type }),
        at = (i, t) => pos[i].map((x, j) => x + vel[i][j] * (t - last[i]));
      for (let i = 0; i < N; i++) tracks.push([snapshot(i, 0)]);
      const push = e => {
          let i = heap.length;
          heap.push(e);
          while (i) {
            const a = (i - 1) >> 1;
            if (heap[a].t <= e.t) break;
            heap[i] = heap[a];
            i = a;
          }
          heap[i] = e;
        },
        pop = () => {
          const first = heap[0],
            e = heap.pop();
          if (heap.length) {
            let i = 0;
            while (2 * i + 1 < heap.length) {
              let j = 2 * i + 1;
              if (j + 1 < heap.length && heap[j + 1].t < heap[j].t) j++;
              if (heap[j].t >= e.t) break;
              heap[i] = heap[j];
              i = j;
            }
            heap[i] = e;
          }
          return first;
        };
      const wall = (i, t) => {
        const q = at(i, t);
        let dt = Infinity,
          axis = -1,
          side = 0;
        for (let j = 0; j < 3; j++) {
          const v = vel[i][j];
          if (Math.abs(v) > 1e-15) {
            const s = v > 0 ? 1 : -1,
              h = ((s > 0 ? L - R : R) - q[j]) / v;
            if (h >= -1e-10 && h < dt) {
              dt = Math.max(0, h);
              axis = j;
              side = s;
            }
          }
        }
        if (axis >= 0 && t + dt <= limit) push({ t: t + dt, i, axis, side, vi: version[i], j: -1 });
      };
      const pair = (i, j, t) => {
        if (!p.collisions) return;
        const a = at(i, t),
          b = at(j, t),
          d = b.map((v, k) => v - a[k]),
          u = vel[j].map((v, k) => v - vel[i][k]),
          A = u.reduce((s, v) => s + v * v, 0),
          B = d.reduce((s, v, k) => s + v * u[k], 0),
          C = d.reduce((s, v) => s + v * v, 0) - 4 * R * R;
        if (A < 1e-20 || B >= 0) return;
        const disc = B * B - A * C;
        if (disc <= 0) return;
        const dt = C / (-B + Math.sqrt(disc));
        if (dt > 1e-10 && t + dt <= limit) push({ t: t + dt, i, j, vi: version[i], vj: version[j] });
      };
      for (let i = 0; i < N; i++) {
        wall(i, 0);
        if (p.collisions) for (let j = i + 1; j < N; j++) pair(i, j, 0);
      }
      let duration = limit,
        totalImpulse = 0,
        wallHits = 0,
        pairHits = 0,
        events = 0;
      while (heap.length) {
        const e = pop();
        if (e.t > limit) break;
        if (e.vi !== version[e.i] || (e.j >= 0 && e.vj !== version[e.j])) continue;
        const ids = e.j < 0 ? [e.i] : [e.i, e.j];
        for (const i of ids) {
          pos[i] = at(i, e.t);
          last[i] = e.t;
        }
        const before = ids.map(i => vel[i].slice());
        if (e.j < 0) {
          const i = e.i;
          pos[i][e.axis] = e.side > 0 ? L - R : R;
          totalImpulse += 2 * m * Math.abs(vel[i][e.axis]) * 1000;
          vel[i][e.axis] *= -1;
          wallHits++;
        } else {
          const i = e.i,
            j = e.j,
            d = pos[j].map((v, k) => v - pos[i][k]),
            len = Math.hypot(...d),
            n = d.map(v => v / len),
            relative = vel[i].reduce((s, v, k) => s + (v - vel[j][k]) * n[k], 0);
          for (let k = 0; k < 3; k++) {
            vel[i][k] -= relative * n[k];
            vel[j][k] += relative * n[k];
          }
          pairHits++;
        }
        for (const i of ids) {
          version[i]++;
          tracks[i].push(snapshot(i, e.t, e.j < 0 ? 1 : 2));
        }
        log.push({
          t: e.t,
          i: e.i,
          j: e.j,
          axis: e.axis,
          side: e.side,
          before,
          after: ids.map(i => vel[i].slice()),
          positions: ids.map(i => pos[i].slice())
        });
        wallLog.push({ t: e.t, impulse: totalImpulse, wall: wallHits, pairs: pairHits });
        events++;
        if (events >= 50000) {
          duration = e.t;
          break;
        }
        for (const i of ids) {
          wall(i, e.t);
          if (p.collisions) for (let j = 0; j < N; j++) if (i !== j) pair(i, j, e.t);
        }
      }
      const lookup = (rows, t) => {
        let lo = 0,
          hi = rows.length;
        while (lo + 1 < hi) {
          const mid = (lo + hi) >> 1;
          if (rows[mid].t <= t) lo = mid;
          else hi = mid;
        }
        return rows[lo];
      };
      const atomAt = (rows, tau) => {
        const a = lookup(rows, tau),
          dt = tau - a.t,
          q = a.p.map((v, j) => v + a.v[j] * dt),
          v = a.v.map(v => v * 1000);
        return {
          x: (q[0] - L / 2) * 1e-9,
          y: q[1] * 1e-9,
          z: (q[2] - L / 2) * 1e-9,
          vx: v[0],
          vy: v[1],
          vz: v[2],
          lastHitAge: a.type ? (tau - a.t) * 1e-12 : -1,
          collisionType: a.type
        };
      };
      // each(a)：逐一取得該時刻每顆粒子的速度分量（m/s），不建立物件；衍生模型的圖表取樣也用它。
      const eachVelocity = (t, each) => {
        const tau = t * 1e12;
        for (let i = 0; i < N; i++) {
          const v = lookup(tracks[i], tau).v;
          each(v[0] * 1000, v[1] * 1000, v[2] * 1000, i);
        }
      };
      const summary = t => {
        const tau = t * 1e12;
        let v2 = 0,
          px = 0,
          py = 0,
          pz = 0;
        eachVelocity(t, (vx, vy, vz) => {
          v2 += vx * vx + vy * vy + vz * vz;
          px += m * vx;
          py += m * vy;
          pz += m * vz;
        });
        const entry = lookup(wallLog, tau),
          temperature = (m * v2) / (3 * N * kB),
          K = 0.5 * m * v2,
          V = (L * 1e-9) ** 3,
          pressure = t > 0 ? entry.impulse / (6 * (L * 1e-9) ** 2 * t) : 0;
        return {
          ...atomAt(tracks[0], tau),
          temperature,
          pressure,
          idealPressure: (N * kB * temperature) / V,
          K,
          E: K,
          rmsSpeed: Math.sqrt(v2 / N),
          wallHits: entry.wall,
          pairHits: entry.pairs,
          totalWallImpulse: entry.impulse,
          momentumX: px,
          momentumY: py,
          momentumZ: pz
        };
      };
      const sample = t => ({ ...summary(t), atoms: tracks.map(rows => atomAt(rows, t * 1e12)) });
      return trajectory(duration * 1e-12, sample, {
        particleMass: m,
        plotSample: summary,
        eachVelocity,
        radius: R * 1e-9,
        collisionLog: log,
        displayScale: 1e9,
        displayLengthUnit: 'nm',
        minimumSceneScale: L * 1.2,
        playbackScale: 1e-12,
        scientificNumbers: true,
        scaleNote: '箱體座標nm；物理時間s，播放放慢10¹²倍。標記粒子0可跟隨／匯出SI軌跡；碰撞衝量不畫成有限連續力。',
        events: [{ t: 0, label: N + '粒子，彈性壁面' + (p.collisions ? '與硬球互撞' : '，粒子可互穿') }],
        endLabel: duration < limit ? '達50000事件上限，停止於最後已解狀態' : '8ps觀察結束',
        bounds: { min: [-L / 2 - 0.3, 0, -L / 2 - 0.3], max: [L / 2 + 0.3, L + 0.3, L / 2 + 0.3] }
      });
    },
    'models/ideal-gas.js'
  );
  M.defs.find(d => d.id === 'ideal-gas').plotMetrics = [
    metric('rmsSpeed', '均方根速率', 'm/s'),
    metric('wallHits', '壁面碰撞次數', '次'),
    metric('pairHits', '粒子碰撞次數', '次'),
    metric('totalWallImpulse', '六壁累積衝量', 'N·s')
  ];
  M.helpers.near(
    'ideal-gas',
    { yaw: -0.4, pitch: 0.22 },
    p => ({ bounds: { min: [-p.L / 2, 0, -p.L / 2], max: [2.7 * p.L, 1.25 * p.L, p.L / 2] } }),
    '壓力—時間圖一開始為什麼跳動得厲害，後來才貼近虛線？把粒子數加到 1000 再比較。'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
