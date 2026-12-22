'use strict';
// 四種基本交互作用：兩個質子相距 r，比較重力、電磁力（精確平方反比）與強、弱作用（Yukawa 型示意）。
// 全部以 log10(F/N) 計算，避免極小值下溢成 0。
(function (M) {
  const { P, M: metric, trajectory } = M.helpers;
  const G = 6.6743e-11,
    mp = 1.67262192369e-27,
    kC = 8.9875517923e9,
    e = 1.602176634e-19,
    hbarC = 3.16152677e-26, // ħc（J·m）
    LN10 = Math.LN10;
  const R_STRONG = 1.4e-15, // 殘餘核力作用距離（約 π 介子康普頓波長）
    R_WEAK = 2.455e-18, // ħ/(M_W c)，M_W ≈ 80.4 GeV/c²
    ALPHA_S = 1, // 強作用耦合量級 ~1
    ALPHA_W = 1 / 30; // 弱作用耦合 α_W = α/sin²θ_W ≈ 1/30
  const FORCES = [
    { key: 'Strong', name: '強作用（示意）', C: ALPHA_S * hbarC, range: R_STRONG, color: '#c0583e' },
    { key: 'EM', name: '電磁力', C: kC * e * e, range: Infinity, color: '#3f7fb5' },
    { key: 'Weak', name: '弱作用（示意）', C: ALPHA_W * hbarC, range: R_WEAK, color: '#8a6fb0' },
    { key: 'G', name: '重力', C: G * mp * mp, range: Infinity, color: '#4f8a5a' }
  ];
  // log10 F = log10 C − 2 log10 r − (r/r₀)/ln10
  const logForce = (f, r) => Math.log10(f.C) - 2 * Math.log10(r) - (Number.isFinite(f.range) ? r / f.range / LN10 : 0);
  // 兩力相等處：C₁e^{−r/a₁} = C₂e^{−r/a₂}（二者都有 1/r²，可解析）
  function crossing(f1, f2) {
    const k = 1 / f1.range - (Number.isFinite(f2.range) ? 1 / f2.range : 0);
    const r = Math.log(f1.C / f2.C) / k;
    return r > 0 && Number.isFinite(r) ? r : null;
  }
  const CROSSINGS = [
    { r: crossing(FORCES[2], FORCES[3]), label: '弱作用降到重力以下' },
    { r: crossing(FORCES[0], FORCES[1]), label: '強作用降到電磁力以下' },
    { r: crossing(FORCES[0], FORCES[3]), label: '強作用降到重力以下' }
  ];
  function schedule(p) {
    const from = p.logR,
      to = p.mode === 0 ? p.logEnd : p.logR,
      span = Math.abs(to - from),
      dir = Math.sign(to - from);
    return {
      from,
      to,
      span,
      dir,
      duration: span > 0 ? span / p.rate : 10,
      logAt: t => from + dir * Math.min(span, p.rate * t)
    };
  }
  function at(r) {
    const out = { r };
    for (const f of FORCES) out['log' + f.key] = logForce(f, r);
    out.order = FORCES.map((f, i) => i).sort((a, b) => out['log' + FORCES[b].key] - out['log' + FORCES[a].key]);
    return out;
  }
  M.register(
    'fundamental-forces',
    '四種基本交互作用：強度與作用距離',
    '近代物理',
    'fundamental-forces',
    [
      P('mode', '模式：0 對數掃描距離 1 固定距離', 0, 1, 1, 0),
      P('logR', '起點（或固定）距離 log₁₀(r/m)', -16, -1, 0.1, -16),
      P('logEnd', '掃描終點 log₁₀(r/m)', -15, 0, 0.5, 0),
      P('rate', '掃描速率（每秒幾個 10 倍）', 0.5, 4, 0.5, 1, '次方/s'),
      { ...P('ranges', '顯示作用距離標尺', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('logR', '距離 log₁₀(r/m)', ''),
      metric('logEM', '電磁力 log₁₀(F/N)', ''),
      metric('logStrong', '強作用（示意）log₁₀(F/N)', '')
    ],
    'F_G = Gm²/r² · F_E = ke²/r²（F_E/F_G ≈ 1.24×10³⁶，與 r 無關）· 示意 F = g²e^{−r/r₀}/r²：強 r₀ ≈ 1.4 fm、弱 r₀ ≈ 2.5×10⁻¹⁸ m',
    '兩個靜止質子相距 r。重力 Gm_p²/r² 與庫侖力 ke²/r² 是精確公式（G = 6.674×10⁻¹¹ N·m²/kg²、m_p = 1.673×10⁻²⁷ kg、k = 8.988×10⁹ N·m²/C²），兩者比值約 1.24×10³⁶，與距離無關。強作用與弱作用沒有簡單的古典力公式，這裡都只用 Yukawa 型 F = g²e^{−r/r₀}/r² 示意「短程」：強作用取核子間的殘餘核力（π 介子交換），作用距離 r₀ ≈ 1.4 fm（π 介子康普頓波長），耦合 g² 取 1×ħc，代表強作用耦合常數量級約 1，因此短距離時約為電磁力（α ≈ 1/137）的 100 倍；弱作用以 W 玻色子交換，r₀ = ħ/(M_W c) ≈ 2.5×10⁻¹⁸ m，耦合取 α_W ≈ 1/30 的 ħc。示意模型忽略了真實核力在 0.5 fm 內的強烈排斥核、自旋與同位旋相依性、弱作用其實主要造成衰變而非推拉，Yukawa 力的精確形式還多一個 (1 + r/r₀) 因子；只用來比較量級與「距離一遠便指數衰減」的特性。力的大小以 log₁₀(F/N) 表示，長條長度也與 log 成正比。',
    [
      '把距離由 0.1 fm 掃到 1 m，電磁力與重力的比值會改變嗎？為什麼原子核外的世界看不到強作用？',
      '在多遠的距離，強作用（示意）會小於質子間的電磁排斥？這和原子核大小（數 fm）有什麼關係？',
      '為什麼重力最弱，卻主宰行星與星系的運動？（提示：電荷有正負、質量只有正。）'
    ],
    p => {
      const sch = schedule(p);
      const events = [];
      if (sch.span > 0)
        for (const c of CROSSINGS) {
          const L = Math.log10(c.r);
          if ((L - sch.from) * sch.dir > 0 && (sch.to - L) * sch.dir > 0)
            events.push({
              t: Math.abs(L - sch.from) / p.rate,
              label: `${c.label}：r ≈ ${(c.r * 1e15).toPrecision(3)} fm`
            });
        }
      events.sort((a, b) => a.t - b.t);
      return trajectory(
        sch.duration,
        t => {
          const L = sch.logAt(t),
            q = at(10 ** L);
          return {
            x: 0,
            y: 1.5,
            z: 0,
            logR: L,
            rFemto: 10 ** (L + 15),
            logG: q.logG,
            logEM: q.logEM,
            logStrong: q.logStrong,
            logWeak: q.logWeak,
            logEMoverG: q.logEM - q.logG,
            logStrongOverEM: q.logStrong - q.logEM,
            strongestIndex: q.order[0]
          };
        },
        {
          events,
          forces: FORCES,
          crossings: CROSSINGS,
          orderAt: r => at(r).order,
          schematic: true,
          hidePrimary: true,
          hideGrid: () => true,
          hideFloor: true,
          bounds: { min: [-5.5, -2.7, -1.5], max: [5.5, 5.8, 1.5] },
          scaleNote: '兩質子的畫面間距按 log₁₀ r 排列（非等比例）；力條長度 ∝ log₁₀(F/N) + 70，標尺每格一個 10 倍。',
          endLabel: sch.span > 0 ? `掃描到 r = 10^${sch.to} m` : '固定距離觀察'
        }
      );
    },
    'models/fundamental-forces.js'
  );
  const def = M.defs.at(-1);
  def.initialView = { yaw: -0.3, pitch: 0.2 };
  def.plotMetrics = [
    metric('logStrong', '強作用（示意）log₁₀F', ''),
    metric('logEM', '電磁力 log₁₀F', ''),
    metric('logWeak', '弱作用（示意）log₁₀F', ''),
    metric('logG', '重力 log₁₀F', ''),
    metric('logEMoverG', '電磁力／重力 log₁₀', ''),
    metric('logStrongOverEM', '強作用／電磁力 log₁₀', ''),
    metric('rFemto', '距離 r', 'fm')
  ];
  M.FundamentalForces = {
    FORCES,
    CROSSINGS,
    R_STRONG,
    R_WEAK,
    logForce,
    crossing,
    at,
    constants: { G, mp, kC, e, hbarC }
  };
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
