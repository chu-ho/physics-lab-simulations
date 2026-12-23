(function (M) {
  'use strict';
  const { P, M: metric, trajectory } = M.helpers,
    D = Math.PI / 180,
    TAU = 2 * Math.PI;
  // Local axes: east +x, zenith +y, north +z. H is positive westward.
  function horizontal(latitude, declination, hourAngle) {
    const f = latitude * D,
      d = declination * D,
      h = hourAngle * D,
      c = Math.cos(d),
      x = -c * Math.sin(h),
      y = Math.sin(f) * Math.sin(d) + Math.cos(f) * c * Math.cos(h),
      z = Math.cos(f) * Math.sin(d) - Math.sin(f) * c * Math.cos(h),
      horizontal = Math.hypot(x, z);
    return {
      x,
      y,
      z,
      altitude: Math.asin(Math.max(-1, Math.min(1, y))) / D,
      azimuth: horizontal < 1e-10 ? 0 : (((Math.atan2(x, z) / D) % 360) + 360) % 360,
      azimuthDefined: horizontal >= 1e-10
    };
  }
  function visibility(latitude, declination) {
    const f = latitude * D,
      d = declination * D,
      A = Math.sin(f) * Math.sin(d),
      B = Math.max(0, Math.cos(f) * Math.cos(d)),
      minimum = A - B,
      maximum = A + B,
      eps = 1e-10;
    let kind, hours;
    if (B < eps) {
      kind = Math.abs(A) < eps ? 'always-horizon' : A > 0 ? 'circumpolar' : 'never-rises';
      hours = A > eps ? 24 : 0;
    } else if (minimum > eps) {
      kind = 'circumpolar';
      hours = 24;
    } else if (maximum < -eps) {
      kind = 'never-rises';
      hours = 0;
    } else if (Math.abs(minimum) < eps) {
      kind = 'grazes-below';
      hours = 24;
    } else if (Math.abs(maximum) < eps) {
      kind = 'grazes-above';
      hours = 0;
    } else {
      kind = 'rises-sets';
      hours = (24 * Math.acos(-A / B)) / Math.PI;
    }
    return {
      kind,
      hours,
      minAltitude: Math.asin(Math.max(-1, minimum)) / D,
      maxAltitude: Math.asin(Math.min(1, maximum)) / D
    };
  }
  M.CelestialSphere = { horizontal, visibility };
  M.register(
    'celestial-sphere',
    '天球模型：恆星周日運動',
    '天文',
    'celestial-sphere',
    [
      P('latitude', '觀測緯度（北正南負）', -90, 90, 1, 25, '°'),
      P('declination', '恆星赤緯', -90, 90, 1, 20, '°'),
      P('ra', '恆星赤經', 0, 24, 0.1, 6, 'h'),
      P('lst', '起始地方恆星時', 0, 24, 0.1, 0, 'h'),
      { ...P('grid', '顯示赤經赤緯網格', 0, 1, 1, 1), visual: true },
      { ...P('track', '顯示完整周日軌跡', 0, 1, 1, 1), visual: true },
      { ...P('angles', '顯示高度與方位角弧', 0, 1, 1, 1), visual: true }
    ],
    [
      metric('altitude', '高度角', '°'),
      metric('azimuth', '方位角（天頂／天底時無定義）', '°'),
      metric('sidereal', '地方恆星時', 'h')
    ],
    'H=LST−α；sin h=sin φ sin δ+cos φ cos δ cos H',
    '觀測者位於球心，北方為方位角0°，由北經東增至360°；赤經α沿天赤道向東，時角H向西。播放1秒代表1個恆星小時，24秒完成一個恆星日；地方恆星時由拉桿指定，沒有曆日、經度或實際星曆換算。星點為可設定座標的示意星，網格不是星座。天球半徑僅為示意；周日運動來自地球自轉，此圖使用固定地平座標觀察。忽略大氣折射、歲差、章動、自行與視差。地平線以下仍以淡線呈現供教學。天頂／天底方位角無定義，數值欄以0°佔位並在畫面註記；極點及掠地平線另列狀態。',
    [
      '先預測：在北緯 25° 觀測，赤緯多少以上的恆星永遠不會落下？調整赤緯並播放，看高度角是否一直大於 0°。',
      '為什麼天北極高度等於觀測緯度？'
    ],
    p => {
      const f = p.latitude * D,
        d = p.declination * D,
        R = 5,
        classification = visibility(p.latitude, p.declination);
      const state = t => {
        const H = 15 * (p.lst + t - p.ra),
          q = horizontal(p.latitude, p.declination, H),
          h = H * D,
          w = TAU / 24,
          c = Math.cos(d);
        return {
          ...q,
          x: R * q.x,
          y: R * q.y,
          z: R * q.z,
          vx: -R * c * Math.cos(h) * w,
          vy: -R * Math.cos(f) * c * Math.sin(h) * w,
          vz: R * Math.sin(f) * c * Math.sin(h) * w,
          hourAngle: ((((H + 180) % 360) + 360) % 360) - 180,
          sidereal: (((p.lst + t) % 24) + 24) % 24,
          aboveHours: classification.hours
        };
      };
      return trajectory(24, state, {
        hidePrimary: true,
        hideGrid: () => true,
        hideFloor: true,
        schematic: true,
        radius: R,
        classification,
        pole: [0, Math.sin(f), Math.cos(f)],
        point: (dec, H) => {
          const q = horizontal(p.latitude, dec, H);
          return [R * q.x, R * q.y, R * q.z];
        },
        bounds: { min: [-6, -6, -6], max: [6, 6, 6] },
        scaleNote: '1秒播放＝1恆星小時；球面距離為示意。高度角負值代表地平線下。',
        endLabel: '一個恆星日完成'
      });
    },
    'models/celestial-sphere.js'
  );
  M.helpers.near(
    'celestial-sphere',
    { yaw: 2.55, pitch: 0.28 },
    () => ({ bounds: { min: [-5.6, -5.2, -5.6], max: [5.6, 6.5, 5.6] }, displayPoint: s => [-s.x, s.y, s.z] }),
    '把觀測緯度改成 0° 和 90°，恆星軌跡和地平面的夾角怎麼變？在赤道和北極，各有多少星星永遠看不到？'
  );
})(typeof module !== 'undefined' && module.exports ? require('../mechanics-models.js') : globalThis.Mechanics);
