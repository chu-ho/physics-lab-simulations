/* Retarded geometry in uniformly moving air; source and receiver stay subsonic. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'doppler',
    '都卜勒效應：移動聲源與觀察者',
    '聲音',
    'doppler',
    [
      P('sourceV', '聲源對地速度', -150, 150, 10, 60, 'm/s'),
      P('observerV', '觀察者對地速度', -150, 150, 10, -20, 'm/s'),
      P('wind', '空氣對地速度（風）', -50, 50, 5, 0, 'm/s'),
      P('distance', '初始水平間距', 200, 1000, 20, 600, 'm'),
      P('offset', '兩路徑橫向間距', 20, 150, 10, 60, 'm'),
      P('temperature', '均勻氣溫', -10, 40, 1, 20, '°C'),
      P('frequency', '聲源頻率', 200, 1000, 20, 440, 'Hz'),
      { ...P('fronts', '顯示代表性波面', 0, 1, 1, 1), visual: true },
      { ...P('analysis', '顯示遲滯路徑分析', 0, 1, 1, 0), visual: true },
      { ...P('listen', '聆聽：0聲源／1觀察者', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('observedFrequency', '收到的頻率', 'Hz'),
      metric('lambdaAhead', '前方縱向波長', 'm'),
      metric('lambdaBehind', '後方縱向波長', 'm')
    ],
    '|ro(t)−rs(τ)−w(t−τ)|=c(t−τ)；fobs=f0[c−n·(vo−w)]/[c−n·(vs−w)]',
    '均勻乾空氣，聲速相對空氣為c，風以固定速度w沿x平流；聲源和觀察者沿兩條平行直線等速運動，橫向間隔避免碰撞與同點方向不定。波源從t=0開始連續發聲。每個波面中心是發射時的聲源位置再隨空氣平流，不跟著當前聲源一起移動；遲滯時間τ解波面與當前觀察者的交會。n取從平流後發射中心指向觀察者的單位向量，故接近／擦身／遠離時接收頻率連續變化，不只切換一個正負號。拉桿範圍保證聲源及觀察者相對空氣皆次音速，不含馬赫錐、震波或超音速多重遲滯解。忽略距離吸收、反射與振幅衰減。畫面按整段路徑示意縮放，波面只每隔整數個實際聲源週期抽樣；前／後波長讀值是沿x方向的真實每週期距離。接收者第一次聽到以前頻率讀值為0，表示尚無訊號；音訊在抵達後按計算頻率合成，不模擬真實音色。播放倍率只改動畫時序，不改物理Hz。',
    [
      '先預測：聲源和觀察者都以 60 m/s 同向前進，聽到的頻率會變嗎？設定後比較收到的頻率，再改成只有聲源移動。',
      '為何觀察者收到的聲音，來自聲源先前的位置？'
    ],
    p => {
      const c = M.Acoustics.soundSpeed(p.temperature),
        vs = p.sourceV,
        vo = p.observerV,
        w = p.wind,
        u = vs - w,
        v = vo - w,
        xs0 = -p.distance / 2,
        xo0 = p.distance / 2,
        b = p.offset;
      const flight = (a, relativeV) => {
        const den = c * c - relativeV * relativeV,
          dot = a * relativeV;
        return (dot + Math.sqrt(dot * dot + den * (a * a + b * b))) / den;
      };
      const arrivalFor = te => te + flight(p.distance + (vo - vs) * te, v),
        arrival = arrivalFor(0),
        duration = Math.max(10, arrival + 2),
        xmin = Math.min(xs0, xs0 + vs * duration, xo0, xo0 + vo * duration),
        xmax = Math.max(xs0, xs0 + vs * duration, xo0, xo0 + vo * duration),
        scale = 10 / (xmax - xmin),
        center = (xmin + xmax) / 2,
        cycles = Math.max(1, Math.ceil((p.frequency * duration) / 48));
      const ray = t => {
        const a = p.distance + (vo - vs) * t,
          delay = flight(a, u),
          te = t - delay,
          nx = (a + u * delay) / (c * delay),
          nz = b / (c * delay),
          ratio = (c - nx * v) / (c - nx * u);
        return { delay, te, nx, nz, ratio };
      };
      const map = (x, z) => [(x - center) * scale, 2, (z - b / 2) * scale],
        wavefront = (te, t) => ({ x: xs0 + vs * te + w * (t - te), z: 0, radius: c * (t - te) });
      return trajectory(
        duration,
        t => {
          const r = ray(t),
            received = t >= arrival,
            sourceX = xs0 + vs * t,
            observerX = xo0 + vo * t;
          return {
            x: observerX,
            y: 0,
            z: b,
            vx: vo,
            vy: 0,
            vz: 0,
            fx: 0,
            fy: 0,
            fz: 0,
            physicalTime: t,
            sourceX,
            observerX,
            sourceFrequency: p.frequency,
            observedFrequency: received ? p.frequency * r.ratio : 0,
            theoreticalFrequency: p.frequency * r.ratio,
            frequencyRatio: r.ratio,
            lambdaAhead: (c + w - vs) / p.frequency,
            lambdaBehind: (c - w + vs) / p.frequency,
            retardedTime: r.te,
            propagationDelay: r.delay,
            rayX: r.nx,
            rayZ: r.nz,
            retardedSourceX: xs0 + vs * r.te,
            convectedCenterX: xs0 + vs * r.te + w * r.delay,
            sourceEnvelope: Math.min(1, t / 0.1),
            receivedEnvelope: received ? Math.min(1, Math.max(0, r.te) / 0.1) : 0,
            sourcePhase: 2 * Math.PI * p.frequency * t,
            receivedPhase: 2 * Math.PI * p.frequency * r.te,
            soundSpeed: c,
            encounterSpeed: c - r.nx * v,
            heard: received ? 1 : 0
          };
        },
        {
          ray,
          arrivalFor,
          arrivalTime: arrival,
          sourceX0: xs0,
          observerX0: xo0,
          c,
          scale,
          map,
          wavefront,
          waveCycles: cycles,
          hideGrid: () => true,
          hidePrimary: true,
          displayPoint: s => map(s.x, s.z),
          sceneZLimit: Math.max(4.8, (b * scale) / 2 + 0.5),
          bounds: {
            min: [-6, 0, -Math.max(5.5, (b * scale) / 2 + 0.8)],
            max: [6, 5, Math.max(5.5, (b * scale) / 2 + 0.8)]
          },
          audio: (s, q) => ({
            frequency: q.listen ? s.theoreticalFrequency : s.sourceFrequency,
            gain: 0.6 * (q.listen ? s.receivedEnvelope : s.sourceEnvelope),
            type: 'sine'
          }),
          events: [
            { t: 0, label: '聲源開始連續發聲；波面中心保留發射位置' },
            { t: arrival, label: '第一個波面抵達觀察者' }
          ],
          scaleNote: '對地速度與對空氣速度分開；波面每' + cycles + '個實際週期取一個。場景距離縮放、SI讀值／CSV不變。',
          endLabel: '都卜勒觀察結束'
        }
      );
    },
    'models/doppler.js'
  );
  const d = M.defs.find(d => d.id === 'doppler');
  d.defaultPlotMetric = 'observedFrequency';
  d.plotMetrics = [
    metric('sourceFrequency', '聲源頻率', 'Hz'),
    metric('frequencyRatio', '頻率比', ''),
    metric('propagationDelay', '遲滯傳播時間', 's'),
    metric('retardedTime', '收到聲音的發射時刻', 's'),
    metric('encounterSpeed', '沿波線遇到波面的相對速度', 'm/s'),
    metric('sourceX', '聲源對地位置', 'm')
  ];
  M.helpers.near(
    'doppler',
    { yaw: -0.3, pitch: 0.5 },
    (p, sim) => ({
      bounds: { min: [-6, 1.8, -sim.sceneZLimit - 0.2], max: [6, 5.8, sim.sceneZLimit] }
    }),
    '比較救護車左右兩側的波面間距：哪一側擠、哪一側疏？把聲源速度改成 0，只讓聽者移動，間距還會改變嗎？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
