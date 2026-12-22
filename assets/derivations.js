/* Step-by-step derivations linked to the live parameters. DOM-free: also loaded by verify-derivations.cjs. */
'use strict';
// 每題回傳 { steps, checks }：steps 依序揭露，算式代入目前參數；checks 把推導結果和模擬讀數並列。
// tolerance 是相對誤差上限；approx: true 表示這一列本來就是近似（如小角近似），差異是教學重點，不算錯。
(function (root) {
  const rad = d => (d * Math.PI) / 180,
    n = (x, digits = 3) => {
      if (!Number.isFinite(x)) return '—';
      if (x === 0) return '0';
      const a = Math.abs(x);
      return a >= 1e4 || a < 1e-3 ? x.toExponential(digits - 1) : (+x.toPrecision(digits)).toString();
    };
  // 在整段運動上取樣，回傳 fn 的最大值與對應狀態（以模擬為準的「量到的值」）。
  function scan(sim, key, count = 4000) {
    let best = null;
    for (let i = 0; i <= count; i++) {
      const t = (sim.duration * i) / count,
        s = sim.sample(t),
        v = typeof key === 'function' ? key(s) : s[key];
      if (!best || v > best.value) best = { value: v, t, s };
    }
    return best;
  }
  // 第一次由正變負的時間（線性內插）；用來量擺動的四分之一週期。
  function firstDownCrossing(sim, key, count = 6000) {
    let prev = sim.sample(0);
    for (let i = 1; i <= count; i++) {
      const t = (sim.duration * i) / count,
        s = sim.sample(t);
      if (prev[key] > 0 && s[key] <= 0) {
        const t0 = (sim.duration * (i - 1)) / count;
        return t0 + ((t - t0) * prev[key]) / (prev[key] - s[key]);
      }
      prev = s;
    }
    return NaN;
  }
  const Derivations = {
    incline(p, sim) {
      const a = rad(p.angle),
        N = p.m * p.g * Math.cos(a),
        drive = p.m * p.g * Math.sin(a),
        mus = Math.max(p.mus, p.mu),
        moving = drive > mus * N,
        acc = moving ? p.g * (Math.sin(a) - p.mu * Math.cos(a)) : 0;
      return {
        steps: [
          {
            title: '1. 畫力圖、選座標',
            text: '沿斜面向下取正 x，垂直斜面向外取正 y。木塊受重力 mg、正向力 N、沿坡向上的摩擦力 f。',
            math: 'mg = ' + n(p.m) + ' × ' + n(p.g) + ' = ' + n(p.m * p.g) + ' N'
          },
          {
            title: '2. 垂直斜面方向平衡',
            text: '垂直斜面沒有加速度，所以正向力抵銷重力的垂直分量。',
            math: 'N = mg cosα = ' + n(p.m * p.g) + ' × cos ' + p.angle + '° = ' + n(N) + ' N'
          },
          {
            title: '3. 會不會滑？',
            text: '重力沿坡分量和最大靜摩擦比較；本模型有效 μₛ = max(μₛ, μₖ)。',
            math:
              'mg sinα = ' +
              n(drive) +
              ' N　' +
              (moving ? '＞' : '≤') +
              '　μₛN = ' +
              n(mus) +
              ' × ' +
              n(N) +
              ' = ' +
              n(mus * N) +
              ' N　→　' +
              (moving ? '會滑動' : '保持靜止')
          },
          {
            title: '4. 沿斜面牛頓第二定律',
            text: moving
              ? '滑動時摩擦力 f = μₖN，沿坡合力 = mg sinα − μₖN，質量約掉。'
              : '靜止時靜摩擦力剛好抵銷重力沿坡分量，合力為零。',
            math: moving
              ? 'a = g(sinα − μₖcosα) = ' +
                n(p.g) +
                ' × (' +
                n(Math.sin(a)) +
                ' − ' +
                n(p.mu) +
                ' × ' +
                n(Math.cos(a)) +
                ') = ' +
                n(acc) +
                ' m/s²'
              : 'f = mg sinα = ' + n(drive) + ' N，a = 0'
          }
        ],
        checks: [
          { label: '沿坡加速度', unit: 'm/s²', derived: acc, simulated: sim.sample(0).ax, tolerance: 1e-9 },
          { label: '正向力', unit: 'N', derived: N, simulated: sim.sample(0).N, tolerance: 1e-9 }
        ]
      };
    },
    pendulum(p, sim) {
      const a0 = rad(p.angle),
        h = p.L * (1 - Math.cos(a0)),
        vmax = Math.sqrt(2 * p.g * h),
        T0 = 2 * Math.PI * Math.sqrt(p.L / p.g),
        quarter = firstDownCrossing(sim, 'angle');
      return {
        steps: [
          {
            title: '1. 最低點比釋放點低多少',
            text: '擺長 L、初始擺角 θ₀，由幾何得高度差。',
            math: 'h = L(1 − cosθ₀) = ' + n(p.L) + ' × (1 − cos ' + p.angle + '°) = ' + n(h) + ' m'
          },
          {
            title: '2. 力學能守恆求最低點速率',
            text: '張力始終垂直速度、不作功，重力位能全部轉成動能，質量約掉。',
            math: '½mv² = mgh　→　v = √(2gh) = √(2 × ' + n(p.g) + ' × ' + n(h) + ') = ' + n(vmax) + ' m/s'
          },
          {
            title: '3. 小角近似的週期',
            text: '角度小時 sinθ ≈ θ，運動方程化為簡諧運動，週期與振幅無關。',
            math: 'T₀ = 2π√(L/g) = 2π√(' + n(p.L) + ' / ' + n(p.g) + ') = ' + n(T0) + ' s'
          },
          {
            title: '4. 大角度時呢？',
            text: '模擬解的是完整方程 θ̈ = −(g/L)sinθ。振幅越大，sinθ 比 θ 小越多，回復力較弱，真實週期比 T₀ 長。',
            math:
              '模擬量到 T = 4 × (第一次過最低點的時間) = 4 × ' +
              n(quarter) +
              ' = ' +
              n(4 * quarter) +
              ' s，比 T₀ 長 ' +
              (((4 * quarter) / T0 - 1) * 100).toFixed(1) +
              '%'
          }
        ],
        checks: [
          { label: '最低點速率', unit: 'm/s', derived: vmax, simulated: scan(sim, 'speed').value, tolerance: 2e-3 },
          { label: '週期（小角近似）', unit: 's', derived: T0, simulated: 4 * quarter, approx: true }
        ]
      };
    },
    spring(p, sim) {
      const w = Math.sqrt(p.k / p.m),
        T = (2 * Math.PI) / w,
        vmax = p.A * w,
        E = 0.5 * p.k * p.A * p.A;
      return {
        steps: [
          {
            title: '1. 牛頓第二定律',
            text: '水平光滑面上只有彈力 F = −kx，所以 ma = −kx，是簡諧運動。',
            math: 'a = −(k/m)x，ω² = k/m'
          },
          {
            title: '2. 角頻率與週期',
            text: '週期只和 m、k 有關，與振幅 A 無關。',
            math: 'ω = √(' + n(p.k) + ' / ' + n(p.m) + ') = ' + n(w) + ' rad/s，T = 2π/ω = ' + n(T) + ' s'
          },
          {
            title: '3. 最大速率',
            text: 'x = A cosωt，微分得 v = −Aω sinωt，通過平衡點時速率最大。',
            math: 'v_max = Aω = ' + n(p.A) + ' × ' + n(w) + ' = ' + n(vmax) + ' m/s'
          },
          {
            title: '4. 總力學能',
            text: '在最大伸長處速度為零，能量全部是彈性位能；之後動能與位能互換，總和不變。',
            math: 'E = ½kA² = ½ × ' + n(p.k) + ' × ' + n(p.A) + '² = ' + n(E) + ' J'
          }
        ],
        checks: [
          {
            label: '最大速率',
            unit: 'm/s',
            derived: vmax,
            simulated: scan(sim, s => Math.abs(s.vx)).value,
            tolerance: 1e-3
          },
          { label: '總力學能', unit: 'J', derived: E, simulated: sim.sample(sim.duration * 0.37).E, tolerance: 1e-9 }
        ]
      };
    },
    'double-slit'(p, sim) {
      const lambda = p.lambda * 1e-9,
        d = p.d * 1e-6,
        spacing = ((lambda * p.L) / d) * 1000,
        theta = Math.asin(lambda / d);
      return {
        steps: [
          {
            title: '1. 兩縫到屏上一點的光程差',
            text: '屏距 L 遠大於縫距 d，從兩縫到屏上同一點的光線近似平行，光程差約為 d sinθ。',
            math: 'Δ = d sinθ ≈ d · y / L'
          },
          {
            title: '2. 亮紋條件',
            text: '光程差為波長整數倍時建設性干涉。',
            math: 'd · yₘ / L = mλ　→　yₘ = mλL / d'
          },
          {
            title: '3. 相鄰亮紋間距',
            text: '相鄰兩條亮紋 m 差 1，間距與 m 無關。',
            math: 'Δy = λL / d = ' + n(p.lambda) + ' nm × ' + n(p.L) + ' m / ' + n(p.d) + ' μm = ' + n(spacing) + ' mm'
          },
          {
            title: '4. 近似是否成立',
            text: '第一條亮紋的偏折角很小，所以 sinθ ≈ tanθ ≈ y/L 的近似成立；改變 λ、L、d 看間距怎麼變。',
            math: 'θ₁ = sin⁻¹(λ/d) = ' + n((theta * 180) / Math.PI) + '°'
          }
        ],
        checks: [
          {
            label: '條紋間距（正屏近軸）',
            unit: 'mm',
            derived: spacing,
            simulated: sim.sample(0).spacing,
            tolerance: 1e-9
          }
        ]
      };
    },
    'vertical-circle'(p, sim) {
      const top = p.v * p.v >= 4 * p.g * p.R,
        vTop = top ? Math.sqrt(p.v * p.v - 4 * p.g * p.R) : NaN,
        NTop = top ? p.m * ((vTop * vTop) / p.R - p.g) : NaN,
        hMax = (p.v * p.v) / (2 * p.g),
        highest = scan(sim, 'y');
      const steps = [
        {
          title: '1. 能量守恆',
          text: '雙面導軌的約束力始終垂直速度、不作功，所以力學能守恆。',
          math: '½mv₀² = ½mv² + mgh'
        },
        {
          title: '2. 能不能到最高點？',
          text: '最高點比最低點高 2R；初動能必須足以爬升 2R。',
          math:
            'v₀² = ' +
            n(p.v * p.v) +
            '　' +
            (top ? '≥' : '＜') +
            '　4gR = ' +
            n(4 * p.g * p.R) +
            '　→　' +
            (top ? '能通過最高點' : '到不了最高點，會往返擺動')
        }
      ];
      if (top)
        steps.push(
          {
            title: '3. 最高點速率',
            text: '代入 h = 2R。',
            math: 'v_top = √(v₀² − 4gR) = ' + n(vTop) + ' m/s'
          },
          {
            title: '4. 最高點的約束力',
            text: '最高點向心方向朝下：N + mg = mv²/R（N 為正表示導軌向圓心推）。',
            math:
              'N = m(v²/R − g) = ' + n(p.m) + ' × (' + n((vTop * vTop) / p.R) + ' − ' + n(p.g) + ') = ' + n(NTop) + ' N'
          }
        );
      else
        steps.push({
          title: '3. 最高可到多高',
          text: '速度降到零時動能全部轉為位能。',
          math: 'h_max = v₀² / (2g) = ' + n(hMax) + ' m（低於 2R = ' + n(2 * p.R) + ' m）'
        });
      return {
        steps,
        checks: top
          ? [
              { label: '最高點速率', unit: 'm/s', derived: vTop, simulated: highest.s.speed, tolerance: 3e-3 },
              { label: '最高點約束力', unit: 'N', derived: NTop, simulated: highest.s.N, tolerance: 3e-3 }
            ]
          : [{ label: '最高高度', unit: 'm', derived: hMax, simulated: highest.value - 0.3, tolerance: 3e-3 }]
      };
    },
    vertical(p, sim) {
      const up = p.v > 0,
        hMax = p.h + (up ? (p.v * p.v) / (2 * p.g) : 0),
        vEnd = Math.sqrt(p.v * p.v + 2 * p.g * p.h),
        T = (p.v + vEnd) / p.g;
      return {
        steps: [
          {
            title: '1. 選座標、寫加速度',
            text: '向上取正。離手後只受重力，加速度固定向下，和質量無關。',
            math: `a = −g = −${n(p.g)} m/s²`
          },
          {
            title: '2. 最高點',
            text: up ? '上升到速度為零時最高。' : '初速不向上，釋放點就是最高點。',
            math: up
              ? `0 = v₀² − 2g(H − h)　→　H = h + v₀²/(2g) = ${n(p.h)} + ${n(p.v)}² / (2 × ${n(p.g)}) = ${n(hMax)} m`
              : `H = h = ${n(p.h)} m`
          },
          {
            title: '3. 落地速率',
            text: '從初位置直接用到地面，不必分上升、下降兩段。',
            math: `v² = v₀² + 2gh　→　v = √(${n(p.v)}² + 2 × ${n(p.g)} × ${n(p.h)}) = ${n(vEnd)} m/s`
          },
          {
            title: '4. 落地時間',
            text: '落地時速度向下，所以末速度是 −v。',
            math: `−v = v₀ − gt　→　t = (v₀ + v)/g = (${n(p.v)} + ${n(vEnd)}) / ${n(p.g)} = ${n(T)} s`
          }
        ],
        checks: [
          { label: '最大高度', unit: 'm', derived: hMax, simulated: scan(sim, 'y').value, tolerance: 1e-3 },
          { label: '落地時間', unit: 's', derived: T, simulated: sim.duration, tolerance: 1e-9 },
          {
            label: '落地速率',
            unit: 'm/s',
            derived: vEnd,
            simulated: Math.abs(sim.sample(sim.duration).vy),
            tolerance: 1e-6
          }
        ]
      };
    },
    friction(p, sim) {
      const N = p.m * p.g,
        mus = Math.max(p.mus, p.mu),
        limit = mus * N,
        push = Math.abs(p.F),
        moving = push > limit,
        a = moving ? (Math.sign(p.F) * (push - p.mu * N)) / p.m : 0,
        T = sim.duration;
      return {
        steps: [
          {
            title: '1. 正向力',
            text: '水平地面、水平施力，鉛直方向平衡。',
            math: `N = mg = ${n(p.m)} × ${n(p.g)} = ${n(N)} N`
          },
          {
            title: '2. 推得動嗎？',
            text: '外力要大於最大靜摩擦才會動；本模型有效 μₛ = max(μₛ, μₖ)。',
            math: `|F| = ${n(push)} N　${moving ? '＞' : '≤'}　μₛN = ${n(mus)} × ${n(N)} = ${n(limit)} N　→　${moving ? '會滑動' : '保持靜止'}`
          },
          {
            title: '3. 摩擦力是多少',
            text: moving ? '滑動後改用動摩擦，大小固定、方向和運動相反。' : '靜止時靜摩擦力等於外力，不是 μₛN。',
            math: moving ? `f = μₖN = ${n(p.mu)} × ${n(N)} = ${n(p.mu * N)} N` : `f = |F| = ${n(push)} N`
          },
          {
            title: '4. 牛頓第二定律',
            text: '合力除以質量，正負號表示方向。',
            math: moving ? `a = (F − f)/m = ${n(a)} m/s²；${n(T)} s 內位移 x = ½at² = ${n(0.5 * a * T * T)} m` : 'a = 0'
          }
        ],
        checks: [
          {
            label: '加速度（由模擬位移 2x/t² 反推）',
            unit: 'm/s²',
            derived: a,
            simulated: (2 * sim.sample(T).x) / (T * T),
            tolerance: 1e-6
          }
        ]
      };
    },
    atwood(p, sim) {
      const total = p.m1 + p.m2,
        a = ((p.m2 - p.m1) * p.g) / total,
        tension = p.m1 * (p.g + a),
        T = sim.duration;
      return {
        steps: [
          {
            title: '1. 兩物共用一條繩',
            text: '繩不伸長、滑輪無質量無摩擦：兩邊加速度大小相同，張力相同。取左物向上為正。',
            math: '左：T − m₁g = m₁a　　右：m₂g − T = m₂a'
          },
          {
            title: '2. 兩式相加消去張力',
            text: '驅動系統的是兩邊重量差，被加速的是總質量。',
            math: `a = (m₂ − m₁)g/(m₁ + m₂) = (${n(p.m2)} − ${n(p.m1)}) × ${n(p.g)} / ${n(total)} = ${n(a)} m/s²`
          },
          {
            title: '3. 代回求張力',
            text: '張力介於兩物重量之間；兩邊等重時才等於重量。',
            math: `T = m₁(g + a) = ${n(p.m1)} × (${n(p.g)} + ${n(a)}) = ${n(tension)} N（m₁g = ${n(p.m1 * p.g)} N，m₂g = ${n(p.m2 * p.g)} N）`
          }
        ],
        checks: [
          {
            label: '加速度（由模擬位移 2s/t² 反推）',
            unit: 'm/s²',
            derived: a,
            simulated: (2 * (sim.sample(T).y - sim.sample(0).y)) / (T * T),
            tolerance: 1e-6
          },
          { label: '繩張力', unit: 'N', derived: tension, simulated: sim.sample(0).tension, tolerance: 1e-9 }
        ]
      };
    },
    collision(p, sim) {
      const total = p.m1 + p.m2,
        e = p.contactMode ? 1 : p.e,
        P = p.m1 * p.v + p.m2 * p.v2,
        c = p.v - p.v2,
        v1 = (P - p.m2 * e * c) / total,
        v2 = (P + p.m1 * e * c) / total,
        loss = 0.5 * ((p.m1 * p.m2) / total) * (1 - e * e) * c * c,
        end = sim.sample(sim.duration),
        kinetic = s => 0.5 * p.m1 * s.vx * s.vx + 0.5 * p.m2 * s.v2 * s.v2;
      return {
        steps: [
          {
            title: '1. 動量守恆',
            text: '碰撞時兩球互推的力是內力，系統總動量不變。',
            math: `m₁v₁ + m₂v₂ = ${n(p.m1)} × ${n(p.v)} + ${n(p.m2)} × (${n(p.v2)}) = ${n(P)} kg·m/s`
          },
          {
            title: '2. 恢復係數',
            text: p.contactMode
              ? '彈性彈簧接觸不損失能量，等同 e = 1。'
              : '分離速率是接近速率的 e 倍。e = 1 為彈性碰撞，e = 0 為黏在一起。',
            math: `v₂′ − v₁′ = e(v₁ − v₂) = ${n(e)} × ${n(c)} = ${n(e * c)} m/s`
          },
          {
            title: '3. 聯立求末速',
            text: '兩個未知數、兩條方程式。',
            math: `v₁′ = [P − m₂e(v₁ − v₂)]/(m₁ + m₂) = ${n(v1)} m/s，v₂′ = [P + m₁e(v₁ − v₂)]/(m₁ + m₂) = ${n(v2)} m/s`
          },
          {
            title: '4. 損失多少動能',
            text: '只有相對運動的動能會損失；質心動能一定保留。',
            math: `ΔK = ½ · m₁m₂/(m₁ + m₂) · (1 − e²)(v₁ − v₂)² = ${n(loss)} J`
          }
        ],
        checks: [
          { label: '左球末速', unit: 'm/s', derived: v1, simulated: end.vx, tolerance: 1e-3 },
          { label: '右球末速', unit: 'm/s', derived: v2, simulated: end.v2, tolerance: 1e-3 },
          {
            label: '碰撞後總動能',
            unit: 'J',
            derived: kinetic(sim.sample(0)) - loss,
            simulated: kinetic(end),
            tolerance: 1e-6
          }
        ]
      };
    },
    conical(p, sim) {
      const a = rad(p.angle),
        R = p.L * Math.sin(a),
        tension = (p.m * p.g) / Math.cos(a),
        speed = Math.sqrt(p.g * R * Math.tan(a)),
        T = (2 * Math.PI * R) / speed,
        s = sim.sample(0);
      return {
        steps: [
          {
            title: '1. 圓的半徑',
            text: '擺錘在水平面上繞圈，半徑是繩長的水平投影，不是繩長。',
            math: `R = L sinθ = ${n(p.L)} × sin ${p.angle}° = ${n(R)} m`
          },
          {
            title: '2. 鉛直方向平衡',
            text: '高度不變，張力的鉛直分量抵銷重力。',
            math: `T cosθ = mg　→　T = ${n(p.m * p.g)} / cos ${p.angle}° = ${n(tension)} N`
          },
          {
            title: '3. 水平方向提供向心力',
            text: '張力的水平分量就是向心力，不要再另外畫一個力。',
            math: `T sinθ = mv²/R　→　v = √(gR tanθ) = ${n(speed)} m/s`
          },
          {
            title: '4. 週期',
            text: '週期只和鉛直高度 L cosθ 有關，與質量無關。',
            math: `T週期 = 2πR/v = 2π√(L cosθ/g) = ${n(T)} s`
          }
        ],
        checks: [
          {
            label: '繩張力（三分量合成）',
            unit: 'N',
            derived: tension,
            simulated: Math.hypot(s.tensionFx, s.tensionFy, s.tensionFz),
            tolerance: 1e-9
          },
          {
            label: '速率（由半圈位移量得）',
            unit: 'm/s',
            derived: speed,
            simulated: (() => {
              const b = sim.sample(T / 2);
              return (Math.PI * Math.hypot(b.x - s.x, b.z - s.z)) / 2 / (T / 2);
            })(),
            tolerance: 1e-6
          }
        ]
      };
    },
    orbit(p, sim) {
      const vc = Math.sqrt(p.GM / p.R),
        v0 = p.ratio * vc,
        L = p.R * v0,
        kepler = Math.abs(p.N - 2) < 1e-9,
        bound = p.ratio * p.ratio < 2,
        axis = p.R / (2 - p.ratio * p.ratio),
        other = 2 * axis - p.R,
        T = 2 * Math.PI * Math.sqrt(axis ** 3 / p.GM),
        end = sim.sample(sim.duration),
        steps = [
          {
            title: '1. 圓軌道速率',
            text: '在初始距離處，引力剛好當向心力時的速率。',
            math: `GM/R² = v²/R　→　v_c = √(GM/R) = √(${n(p.GM)} / ${n(p.R)}) = ${n(vc)} m/s`
          },
          {
            title: '2. 角動量守恆',
            text: '引力永遠指向中心，力矩為零，所以掃過面積的快慢不變（克卜勒第二定律）；力的距離指數改變也成立。',
            math: `L/m = R v₀ = ${n(p.R)} × ${n(p.ratio)} × ${n(vc)} = ${n(L)} m²/s`
          }
        ],
        checks = [
          {
            label: '最後時刻的單位質量角動量',
            unit: 'm²/s',
            derived: L,
            simulated: Math.abs(end.x * end.vz - end.z * end.vx),
            tolerance: 1e-4
          }
        ];
      if (!kepler)
        steps.push({
          title: '3. 指數不是 2',
          text: '只有平方反比（與正比於距離）的引力才保證軌道閉合。把指數調回 2，可以繼續推導橢圓與週期。',
          math: `F ∝ 1/r^${n(p.N)}`
        });
      else if (!bound)
        steps.push({
          title: '3. 會不會飛走？',
          text: '總能量不為負，行星不再回來。',
          math: `v₀/v_c = ${n(p.ratio)} ≥ √2`
        });
      else {
        steps.push(
          {
            title: '3. 由能量求半長軸',
            text: '橢圓軌道的總能量只由半長軸決定。',
            math: `½v₀² − GM/R = −GM/(2a)　→　a = R/(2 − (v₀/v_c)²) = ${n(axis)} m，另一端距離 2a − R = ${n(other)} m`
          },
          {
            title: '4. 週期（克卜勒第三定律）',
            text: 'T² 正比於 a³，和橢圓多扁無關。',
            math: `T = 2π√(a³/GM) = ${n(T)} s`
          }
        );
        if (T / 2 < sim.duration) {
          const half = sim.sample(T / 2);
          checks.push({
            label: '半個週期後與中心的距離',
            unit: 'm',
            derived: other,
            simulated: Math.hypot(half.x, half.z),
            tolerance: 1e-3
          });
        }
      }
      return { steps, checks };
    },
    'airplane-drop'(p, sim) {
      const T = Math.sqrt((2 * p.h) / p.g),
        x = p.v * T,
        vy = p.g * T,
        speed = Math.hypot(p.v, vy),
        before = sim.sample(T * (1 - 1e-7)).balls[0];
      return {
        steps: [
          {
            title: '1. 兩個方向分開看',
            text: '離機瞬間，球和飛機有相同的水平速度；水平方向不受力，鉛直方向是自由落體。',
            math: `x = vt，y = h − ½gt²；v = ${n(p.v)} m/s，h = ${n(p.h)} m`
          },
          {
            title: '2. 落地時間由高度決定',
            text: '飛多快都不影響落地時間。',
            math: `t = √(2h/g) = √(2 × ${n(p.h)} / ${n(p.g)}) = ${n(T)} s`
          },
          {
            title: '3. 水平位移',
            text: '這就是投彈要提早的距離。球落地時，飛機仍在它正上方。',
            math: `x = vt = ${n(p.v)} × ${n(T)} = ${n(x)} m`
          },
          {
            title: '4. 落地速度',
            text: '水平與鉛直分量以畢氏定理合成。',
            math: `v_y = gt = ${n(vy)} m/s，|v| = √(v² + v_y²) = ${n(speed)} m/s`
          }
        ],
        checks: [
          { label: '落地水平位移', unit: 'm', derived: x, simulated: before.x, tolerance: 1e-5 },
          {
            label: '落地速率',
            unit: 'm/s',
            derived: speed,
            simulated: Math.hypot(before.vx, before.vy),
            tolerance: 1e-5
          },
          { label: '落地時飛機的水平位置', unit: 'm', derived: x, simulated: sim.sample(T).planeX, tolerance: 1e-5 }
        ]
      };
    },
    'image-drawing'(p, sim) {
      const mirror = p.kind >= 2,
        converging = p.kind === 0 || p.kind === 3,
        name = ['凸透鏡', '凹透鏡', '凸面鏡', '凹面鏡'][p.kind],
        f = converging ? p.f : -p.f,
        inverse = 1 / f - 1 / p.u,
        infinite = Math.abs(inverse) < 1e-9,
        v = 1 / inverse,
        M = -v / p.u,
        ray = key => sim.rays.find(r => r.key === key),
        a = ray('parallel'),
        b = ray('central');
      return {
        steps: [
          {
            title: '1. 焦距的正負號',
            text: `${name}會讓平行光${converging ? '會聚' : '發散'}，焦距取${converging ? '正' : '負'}。`,
            math: `f = ${n(f)} m，物距 u = ${n(p.u)} m`
          },
          {
            title: '2. 成像公式',
            text: '透鏡和面鏡用同一條公式，只差實像在哪一側。',
            math: `1/v = 1/f − 1/u = ${n(1 / f)} − ${n(1 / p.u)} = ${n(infinite ? 0 : inverse)} 1/m`
          },
          {
            title: '3. 像在哪裡',
            text: infinite
              ? '物在焦點上，出射光平行，不成像（像在無限遠）。'
              : v > 0
                ? `像距為正：實像，在${mirror ? '鏡前（和物同側）' : '透鏡另一側'}，光屏接得到。`
                : `像距為負：虛像，在${mirror ? '鏡後' : '和物同側'}，光屏接不到。`,
            math: infinite ? 'u = f　→　v → ∞' : `v = ${n(v)} m`
          },
          {
            title: '4. 放大率',
            text: infinite
              ? '像在無限遠時，改用視角比較大小。'
              : `${M > 0 ? '正立' : '倒立'}，${Math.abs(Math.abs(M) - 1) < 1e-9 ? '和物等大' : Math.abs(M) > 1 ? '放大' : '縮小'}。`,
            math: infinite ? '—' : `M = −v/u = ${n(M)}，像高 = ${n(M)} × ${n(p.height)} = ${n(M * p.height)} m`
          }
        ],
        checks: [
          {
            label: '像距倒數（由平行光線與中心光線的交點）',
            unit: '1/m',
            derived: infinite ? 0 : inverse,
            simulated: infinite ? 0 : (b.slope - a.slope) / (a.hit - b.hit),
            tolerance: 1e-6
          }
        ]
      };
    },
    'layered-refraction'(p, sim) {
      const ns = sim.ns,
        deg = x => (x * 180) / Math.PI,
        q = ns[0] * Math.sin(rad(p.angle)),
        stop = ns.findIndex(value => q / value >= 1 - 1e-12),
        last = stop < 0 ? ns.length : stop,
        checks = [];
      for (let i = 1; i < last; i++) {
        const seg = sim.segments.find(s => s.layer === i && s.dx > 0);
        if (seg)
          checks.push({
            label: `第 ${i + 1} 層內與法線夾角`,
            unit: '°',
            derived: deg(Math.asin(q / ns[i])),
            simulated: deg(Math.atan2(seg.end[1] - seg.start[1], seg.end[0] - seg.start[0])),
            tolerance: 1e-6
          });
      }
      if (stop > 0) {
        const at = sim.segments.findIndex(s => s.layer === stop - 1 && s.dx < 0);
        if (at > 0)
          checks.push({
            label: `第 ${stop} 層全反射後的反射角`,
            unit: '°',
            derived: deg(Math.asin(q / ns[stop - 1])),
            simulated: deg(Math.atan2(sim.segments[at].dz, -sim.segments[at].dx)),
            tolerance: 1e-6
          });
      }
      if (!checks.length)
        checks.push({
          label: '第 1 層入射角',
          unit: '°',
          derived: +p.angle,
          simulated: deg(Math.atan2(sim.segments[0].dz, sim.segments[0].dx)),
          tolerance: 1e-6
        });
      return {
        steps: [
          {
            title: '1. 每個界面都用司乃耳定律',
            text: '界面互相平行，所以這一面的折射角就是下一面的入射角。',
            math: 'n₁ sinθ₁ = n₂ sinθ₂ = n₃ sinθ₃ = n₄ sinθ₄'
          },
          {
            title: '2. 不變量',
            text: '每層的 n sinθ 都等於第一層的值。',
            math: `n₁ sinθ₁ = ${n(ns[0])} × sin ${p.angle}° = ${n(q)}`
          },
          {
            title: '3. 各層的角度',
            text: '折射率越大，光線越靠近法線。中間各層不影響最後一層的角度。',
            math: ns
              .slice(0, last)
              .map(
                (value, i) =>
                  `θ${'₁₂₃₄'[i]} = sin⁻¹(${n(q)}/${n(value)}) = ${n(deg(Math.asin(Math.min(1, q / value))))}°`
              )
              .join('，')
          },
          {
            title: '4. 有沒有全反射',
            text: stop > 0 ? '算出 sinθ 不小於 1，光進不了下一層。' : '每層算出的 sinθ 都小於 1，光可以一路穿過。',
            math:
              stop > 0
                ? `sinθ${'₁₂₃₄'[stop]} = ${n(q)} / ${n(ns[stop])} = ${n(q / ns[stop])} ≥ 1　→　第 ${stop} 層與第 ${stop + 1} 層間全反射`
                : `最大的 sinθ = ${n(q / Math.min(...ns))} ＜ 1`
          }
        ],
        checks
      };
    },
    'standing-waves'(p, sim) {
      const B = p.A * p.ratio;
      if (p.mode !== 3) {
        const sign = p.mode === 2 ? -1 : 1,
          sum = p.A + sign * B,
          meet = 4 / p.c;
        return {
          steps: [
            {
              title: '1. 兩個脈衝何時相遇',
              text: '兩脈衝從 x = ∓4 m 以相同波速相向前進，在原點相遇。',
              math: `t = 4 / c = 4 / ${n(p.c)} = ${n(meet)} s`
            },
            {
              title: '2. 疊加原理',
              text: '重疊時，位移是兩個波各自位移的和；不是能量或速度直接相加。',
              math: 'y = y右 + y左'
            },
            {
              title: '3. 相遇瞬間的位移',
              text: sign > 0 ? '兩個都向上，建設性干涉。' : '一上一下，破壞性干涉；兩波振幅相同時完全抵消。',
              math: `y = ${n(p.A)} ${sign > 0 ? '+' : '−'} ${n(B)} = ${n(sum)} m`
            }
          ],
          checks: [
            { label: '相遇瞬間原點的位移', unit: 'm', derived: sum, simulated: sim.field(0, meet).u, tolerance: 1e-3 }
          ]
        };
      }
      const f = p.c / p.lambda,
        half = (2 * Math.PI * p.track) / p.lambda + rad(p.phase) / 2,
        envelope = Math.sqrt((p.A - B) ** 2 + 4 * p.A * B * Math.sin(half) ** 2),
        amplitude = Math.hypot(sim.field(p.track, 0).u, sim.field(p.track, 1 / f / 4).u);
      return {
        steps: [
          {
            title: '1. 頻率',
            text: '兩個行波的波長和波速相同，頻率也相同。',
            math: `f = c/λ = ${n(p.c)} / ${n(p.lambda)} = ${n(f)} Hz`
          },
          {
            title: '2. 兩波相加',
            text: '兩波振幅相同時，空間與時間分離：每個位置各有固定的振幅。',
            math: 'A sin(kx − ωt) + A sin(kx + ωt) = 2A sin(kx) cos(ωt)'
          },
          {
            title: '3. 節點與腹點',
            text: '波節間隔半個波長；左右波振幅不同時，節點不會完全靜止。',
            math: `間隔 = λ/2 = ${n(p.lambda / 2)} m；腹點振幅 = ${n(p.A)} + ${n(B)} = ${n(p.A + B)} m，節點振幅 = ${n(p.A - B)} m`
          },
          {
            title: '4. 追蹤點的振幅',
            text: '代入追蹤點位置與初相位。',
            math: `√[(A右 − A左)² + 4A右A左 sin²(kx + φ/2)] = ${n(envelope)} m`
          }
        ],
        checks: [
          {
            label: '追蹤點振幅（由相差 1/4 週期的兩次位移）',
            unit: 'm',
            derived: envelope,
            simulated: amplitude,
            tolerance: 1e-4
          },
          { label: '頻率', unit: 'Hz', derived: f, simulated: sim.sample(0).frequency, tolerance: 1e-9 }
        ]
      };
    },
    doppler(p, sim) {
      const c = 331.3 * Math.sqrt(1 + p.temperature / 273.15),
        u = p.sourceV - p.wind,
        v = p.observerV - p.wind,
        ahead = (c - u) / p.frequency,
        onAxis = (p.frequency * (c - v)) / (c - u),
        first = sim.sample(sim.arrivalTime * (1 + 1e-9)),
        t = sim.arrivalTime + 1,
        h = 1e-4,
        s = sim.sample(t),
        exact = (p.frequency * (c - s.rayX * v)) / (c - s.rayX * u);
      return {
        steps: [
          {
            title: '1. 聲速與相對空氣的速度',
            text: '聲波以空氣為準，所以先扣掉風速。向觀察者的方向取正。',
            math: `c = ${n(c, 4)} m/s；聲源 ${n(u)} m/s，觀察者 ${n(v)} m/s（相對空氣）`
          },
          {
            title: '2. 聲源運動改變波長',
            text: '每發出一個波，聲源又前進一段，前方波長因此改變。',
            math: `λ前 = (c − v源)/f = (${n(c, 4)} − ${n(u)}) / ${n(p.frequency)} = ${n(ahead)} m`
          },
          {
            title: '3. 觀察者運動改變接收快慢',
            text: '觀察者每秒遇到的波數，是相對波速除以波長。',
            math: `f′ = (c − v觀)/λ前 = f(c − v觀)/(c − v源) = ${n(onAxis, 4)} Hz`
          },
          {
            title: '4. 不在同一直線上時',
            text: '模擬中兩條路徑有橫向間距，只有沿連線的速度分量有效；越接近擦身而過，和第 3 步差越多。',
            math: `f′ = f(c − v觀 cosα)/(c − v源 cosα)；t = ${n(t)} s 時 cosα = ${n(s.rayX)}，f′ = ${n(exact, 4)} Hz`
          }
        ],
        checks: [
          { label: '前方波長', unit: 'm', derived: ahead, simulated: first.lambdaAhead, tolerance: 2e-3 },
          {
            label: '收到的頻率（由接收相位變化量得）',
            unit: 'Hz',
            derived: exact,
            simulated: (sim.sample(t + h).receivedPhase - sim.sample(t - h).receivedPhase) / (2 * Math.PI * 2 * h),
            tolerance: 2e-3
          },
          {
            label: '剛聽到時的頻率（當成同一直線）',
            unit: 'Hz',
            derived: onAxis,
            simulated: first.observedFrequency,
            approx: true
          }
        ]
      };
    },
    'emf-power'(p, sim) {
      const R = p.mode === 1 ? 2 * p.load : p.mode === 2 ? p.load / 2 : p.load,
        I = p.closed ? p.emf / (R + p.internal) : 0,
        V = p.emf - I * p.internal,
        P = I * V,
        T = sim.duration,
        end = sim.sample(T);
      return {
        steps: [
          {
            title: '1. 外電路的等效電阻',
            text: ['只有一個燈泡。', '兩燈串聯，電阻相加。', '兩個相同燈泡並聯，電阻減半。'][p.mode],
            math: `R外 = ${['R', '2R', 'R/2'][p.mode]} = ${n(R)} Ω`
          },
          {
            title: '2. 電流',
            text: p.closed ? '電動勢推動電流通過外電阻和內電阻。' : '開關斷開，沒有通路，電流為零。',
            math: p.closed ? `I = ε/(R外 + r) = ${n(p.emf)} / (${n(R)} + ${n(p.internal)}) = ${n(I)} A` : 'I = 0'
          },
          {
            title: '3. 端電壓',
            text: '內電阻分掉一部分電壓；電流越大，端電壓越低。',
            math: `V = ε − Ir = ${n(p.emf)} − ${n(I)} × ${n(p.internal)} = ${n(V)} V`
          },
          {
            title: '4. 功率去了哪裡',
            text: '電池供應的功率等於負載與內電阻消耗的總和。',
            math: `εI = ${n(p.emf * I)} W = 負載 IV ${n(P)} W + 內電阻 I²r ${n(I * I * p.internal)} W`
          }
        ],
        checks: [
          { label: '電流（由累積電量 Q/t）', unit: 'A', derived: I, simulated: end.charge / T, tolerance: 1e-9 },
          { label: '端電壓', unit: 'V', derived: V, simulated: end.terminalVoltage, tolerance: 1e-9 },
          { label: '負載功率（由累積能量 W/t）', unit: 'W', derived: P, simulated: end.loadEnergy / T, tolerance: 1e-9 }
        ]
      };
    },
    'charged-particle'(p, sim) {
      const m = p.mass * 1.66054e-27,
        q = 1.60218e-19,
        B = p.field * 1e-3,
        a = rad(p.angle),
        across = p.speed * 1e3 * Math.sin(a),
        along = p.angle === 90 ? 0 : p.speed * 1e3 * Math.cos(a),
        r = (m * across) / (q * B),
        T = (2 * Math.PI * m) / (q * B),
        half = sim.sample(sim.duration / 2),
        start = sim.sample(0);
      return {
        steps: [
          {
            title: '1. 把速度分成兩個分量',
            text: '只有垂直磁場的分量會受力；平行分量維持不變。',
            math: `v⊥ = v sinθ = ${n(across / 1e3)} km/s，v∥ = v cosθ = ${n(along / 1e3)} km/s`
          },
          {
            title: '2. 磁力提供向心力',
            text: '磁力永遠垂直速度，只改變方向，不改變快慢。',
            math: `qv⊥B = mv⊥²/r　→　r = mv⊥/(qB) = ${n(r * 100)} cm`
          },
          {
            title: '3. 週期和速度無關',
            text: '跑得快，圓也等比例變大。',
            math: `T = 2πm/(qB) = ${n(T * 1e6)} μs`
          },
          {
            title: '4. 螺距',
            text: '一邊繞圈、一邊沿磁場等速前進，合成螺旋線。',
            math: `h = v∥T = ${n(along * T * 100)} cm`
          }
        ],
        checks: [
          {
            label: '迴旋半徑（由半圈位移的一半）',
            unit: 'cm',
            derived: r * 100,
            simulated: 50 * Math.hypot(half.x - start.x, half.z - start.z),
            tolerance: 1e-4
          },
          {
            label: '螺距（由一圈軸向位移）',
            unit: 'cm',
            derived: along * T * 100,
            simulated: (sim.sample(sim.duration).y - start.y) * 100,
            tolerance: 1e-4
          },
          { label: '週期', unit: 'μs', derived: T * 1e6, simulated: start.periodMicroseconds, tolerance: 1e-4 }
        ]
      };
    },
    photoelectric(p, sim) {
      const h = 4.13567e-3,
        E = h * p.frequency,
        f0 = p.workFunction / h,
        out = p.frequency > f0,
        K = out ? E - p.workFunction : 0,
        s = sim.sample(0);
      return {
        steps: [
          {
            title: '1. 一個光子的能量',
            text: '光子能量只由頻率決定，和光的強弱無關。',
            math: `E = hf = 4.136×10⁻³ eV/THz × ${n(p.frequency, 4)} THz = ${n(E)} eV`
          },
          {
            title: '2. 夠不夠打出電子',
            text: '光子能量必須超過逸出功 W；不夠時，光再強也沒有光電子。',
            math: `截止頻率 f₀ = W/h = ${n(p.workFunction)} / 4.136×10⁻³ = ${n(f0, 4)} THz　→　f ${out ? '＞ f₀，有光電子' : '≤ f₀，沒有光電子'}`
          },
          {
            title: '3. 最大初動能',
            text: '一個光子交給一個電子，扣掉逸出功後剩下的就是動能。',
            math: out ? `Kmax = hf − W = ${n(E)} − ${n(p.workFunction)} = ${n(K)} eV` : 'Kmax = 0（沒有光電子）'
          },
          {
            title: '4. 遏止電壓',
            text: '反向電壓剛好讓最快的電子到不了集極；以 eV 為單位時數值和 Kmax 相同。',
            math: `eV₀ = Kmax　→　V₀ = ${n(K)} V`
          }
        ],
        checks: [
          { label: '光子能量', unit: 'eV', derived: E, simulated: s.photonEnergy, tolerance: 1e-5 },
          { label: '截止頻率', unit: 'THz', derived: f0, simulated: s.cutoffFrequency, tolerance: 1e-5 },
          { label: '遏止電壓', unit: 'V', derived: K, simulated: s.stoppingVoltage, tolerance: 5e-3 }
        ]
      };
    },
    'hydrogen-spectrum'(p, sim) {
      const E1 = 13.6,
        upper = p.lower + p.jump,
        low = -E1 / p.lower ** 2,
        high = -E1 / upper ** 2,
        delta = high - low,
        lambda = 1240 / delta,
        s = sim.sample(0),
        series = ['', '來曼', '巴耳末', '帕申', '布拉克'][p.lower];
      return {
        steps: [
          {
            title: '1. 能階公式',
            text: '能量為負，表示電子被束縛；n 越大越接近零。',
            math: `Eₙ = −13.6/n² eV　→　E${p.lower} = ${n(low)} eV，E${upper} = ${n(high)} eV`
          },
          {
            title: '2. 光子帶走（或帶來）能階差',
            text: p.absorption ? '吸收光子，電子由低能階跳到高能階。' : '電子由高能階掉到低能階，放出一個光子。',
            math: `ΔE = E${upper} − E${p.lower} = ${n(delta)} eV`
          },
          {
            title: '3. 換算波長',
            text: `能階差越大，波長越短。低能階 n = ${p.lower}，屬於${series}系。`,
            math: `λ = hc/ΔE = 1240 eV·nm / ${n(delta)} eV = ${n(lambda, 4)} nm`
          }
        ],
        checks: [
          { label: '光子能量', unit: 'eV', derived: delta, simulated: s.delta, tolerance: 5e-4 },
          { label: '波長', unit: 'nm', derived: lambda, simulated: s.wavelength, tolerance: 5e-4 }
        ]
      };
    }
  };
  // 推導與模擬的相對差；分母取兩者較大絕對值，避免接近零時爆掉。
  function derivationDiff(check) {
    const scale = Math.max(Math.abs(check.derived), Math.abs(check.simulated), 1e-12);
    return Math.abs(check.derived - check.simulated) / scale;
  }
  const api = { Derivations, derivationDiff, formatDerivationNumber: n };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.assign(root, api);
})(typeof globalThis !== 'undefined' ? globalThis : this);
