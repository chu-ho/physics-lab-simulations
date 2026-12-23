/* Finite sound packet in uniform stationary dry air, exact retarded envelope. */
(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers;
  M.register(
    'sound-speed',
    '聲速：溫度與聲音抵達時間',
    '聲音',
    'sound-speed',
    [
      P('temperature', '環境溫度：北風冷／太陽熱', -30, 50, 1, 20, '°C'),
      P('distance', '兩人之間的直線距離', 100, 1500, 10, 600, 'm'),
      P('pulse', '發聲持續時間', 0.1, 1, 0.05, 0.3, 's'),
      P('frequency', '示意純音頻率', 300, 900, 20, 500, 'Hz'),
      { ...P('fronts', '顯示聲包前緣／後緣', 0, 1, 1, 1), visual: true },
      { ...P('path', '顯示傳播路徑', 0, 1, 1, 1), visual: true },
      { ...P('listen', '聆聽位置：0小明／1姊姊', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('soundSpeed', '乾空氣聲速', 'm/s'),
      metric('travelTime', '單程傳播時間', 's'),
      metric('temperature', '環境溫度', '°C')
    ],
    'c=√(γRTK/M)，TK=θ+273.15；Δt=d/c；接收包絡 A(t)=A源(t−d/c)',
    '兩人靜止、位於等高山頂，聲音沿直線穿過均勻靜止乾空氣；γ=1.4、M=0.0289652kg/mol。太陽與北風圖示只表示溫度控制，未加入真正的風速平流。忽略濕度、地形反射、吸收、繞射及距離造成的振幅衰減，只比較傳播時間；不把前緣當成向前跑的空氣分子。開始0.2s後發出有限聲包，以sin²包絡平滑起落，接收者完整延遲d/c，聲音尚未抵達前包絡嚴格為零。圖示只畫聲包包絡與前後緣，並非逐一繪出數百Hz的真實壓力波峰。地形、人物大小及橫向距離按場景示意縮放，SI距離與時間、CSV保持真值；參考網格不顯示假造公尺刻度。純音為教學提示，非原版哭聲；聆聽位置開關只改音訊觀察，不改傳播。正常1×播放以物理秒同步，其他播放倍率會縮放事件的牆鐘間隔，但不改音高。',
    [
      '先預測：氣溫由 0 °C 升到 40 °C，600 m 外的聲音會早到多少？分別設定，比較單程傳播時間。',
      '姊姊聽到聲音時，小明是否可能已經停止發聲？聲波前緣是否代表空氣粒子的速度？'
    ],
    p => {
      const c = M.Acoustics.soundSpeed(p.temperature),
        delay = p.distance / c,
        emit = 0.2,
        arrival = emit + delay,
        end = arrival + p.pulse,
        duration = end + 0.5,
        envelope = (time, x) => M.Acoustics.pulseEnvelope(time, emit + x / c, p.pulse);
      const span = 2 + (4.5 * (p.distance - 100)) / 1400;
      return trajectory(
        duration,
        t => {
          const head = c * Math.max(0, t - emit),
            tail = c * Math.max(0, t - emit - p.pulse),
            sourceEnvelope = envelope(t, 0),
            receiverEnvelope = envelope(t, p.distance);
          return {
            x: p.distance,
            y: 0,
            z: 0,
            vx: 0,
            vy: 0,
            fx: 0,
            fy: 0,
            physicalTime: t,
            temperature: p.temperature,
            soundSpeed: c,
            travelTime: delay,
            arrivalTime: arrival,
            sourceEnvelope,
            receiverEnvelope,
            wavefrontDistance: head,
            packetTailDistance: tail,
            frontArrived: t >= arrival ? 1 : 0,
            packetPassed: t >= end ? 1 : 0,
            frequency: p.frequency
          };
        },
        {
          soundSpeed: c,
          travelTime: delay,
          emitTime: emit,
          arrivalTime: arrival,
          packetEnd: end,
          envelope,
          hidePrimary: true,
          hideGrid: () => true,
          // 畫面半距 D 與 scenes-sound-speed.js 相同：100 m → 2，1500 m → 6.5。
          displayPoint: s => [-span + (2 * span * s.x) / p.distance, 2.8, 0],
          bounds: { min: [-span - 1.6, 0, -2.5], max: [span + 1.6, 5, 2.5] },
          audio: (state, parameters) => ({
            frequency: state.frequency,
            gain: 0.7 * (parameters.listen ? state.receiverEnvelope : state.sourceEnvelope),
            type: 'sine'
          }),
          events: [
            { t: emit, label: '小明開始發聲' },
            { t: emit + p.pulse, label: '小明發聲結束' },
            { t: arrival, label: '聲包前緣抵達姊姊' },
            { t: end, label: '聲包後緣通過姊姊' }
          ].sort((a, b) => a.t - b.t),
          scaleNote:
            '兩山與人物為示意比例；實際距離見拉桿，傳播時間採d/c。波帶為包絡，並非壓力的每個週期；聆聽位置不改物理。',
          endLabel: '聲包已通過接收者'
        }
      );
    },
    'models/sound-speed.js'
  );
  M.defs.find(d => d.id === 'sound-speed').defaultPlotMetric = 'receiverEnvelope';
  M.defs.find(d => d.id === 'sound-speed').plotMetrics = [
    metric('sourceEnvelope', '小明發聲包絡', ''),
    metric('receiverEnvelope', '姊姊收到包絡', ''),
    metric('wavefrontDistance', '前緣走過距離', 'm'),
    metric('packetTailDistance', '後緣走過距離', 'm'),
    metric('arrivalTime', '前緣抵達時刻', 's')
  ];
  M.helpers.near(
    'sound-speed',
    { yaw: -0.2, pitch: 0.16 },
    p => {
      const half = 2 + (4.5 * (p.distance - 100)) / 1400,
        wide = Math.max(4, half + 2);
      return {
        half,
        displayPoint: s => [-half + (2 * half * s.x) / p.distance, 3.1, 0],
        bounds: { min: [-wide, 0, -1.7], max: [wide, 9.4, 1.7] }
      };
    },
    '碼錶停下時，用距離除以時間算出聲速。把氣溫由 0 °C 調到 40 °C，碼錶少了幾秒？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
