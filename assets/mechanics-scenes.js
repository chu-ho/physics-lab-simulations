'use strict';
const colors = { mint: '#168579', purple: '#8b5ac4', orange: '#cf7632', dark: '#46616a', light: '#b7c7c4' };
function box(center, size, color = '#738c90', tilt = 0) {
  const [x, y, z] = center,
    [a, b, c] = size.map(v => v / 2),
    V = (i, j, k) => [
      x + i * a * Math.cos(tilt) - j * b * Math.sin(tilt),
      y + i * a * Math.sin(tilt) + j * b * Math.cos(tilt),
      z + k * c
    ];
  polygon([V(-1, 1, -1), V(1, 1, -1), V(1, 1, 1), V(-1, 1, 1)], '#b7c7c4', '#526c77');
  polygon([V(-1, -1, 1), V(1, -1, 1), V(1, 1, 1), V(-1, 1, 1)], color, '#526c77');
  polygon([V(1, -1, 1), V(1, -1, -1), V(1, 1, -1), V(1, 1, 1)], '#46616a', '#526c77');
  polygon([V(-1, -1, -1), V(-1, -1, 1), V(-1, 1, 1), V(-1, 1, -1)], color, '#526c77');
  polygon([V(-1, -1, -1), V(1, -1, -1), V(1, 1, -1), V(-1, 1, -1)], color, '#526c77');
}
function ring(center, radius, plane = 'xz', color = '#526c77', width = 2) {
  for (let i = 0; i < 64; i++) {
    const v = a =>
      plane === 'xy'
        ? [center[0] + radius * Math.sin(a), center[1] - radius * Math.cos(a), center[2]]
        : plane === 'yz'
          ? [center[0], center[1] + radius * Math.cos(a), center[2] + radius * Math.sin(a)]
          : [center[0] + radius * Math.cos(a), center[1], center[2] + radius * Math.sin(a)];
    segment(v((i * TAU) / 64), v(((i + 1) * TAU) / 64), color, width);
  }
}
function coil(a, b, color = '#607a82', radius = 0.18) {
  const delta = vector(b, a),
    axis = norm(delta),
    ref = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0],
    u = norm(cross(axis, ref)),
    v = cross(axis, u),
    N = 100;
  let prev = a;
  for (let i = 1; i <= N; i++) {
    const f = i / N,
      r = i === N ? 0 : radius,
      ang = f * TAU * 10,
      next = a.map((x, j) => x + delta[j] * f + r * (u[j] * Math.cos(ang) + v[j] * Math.sin(ang)));
    segment(prev, next, color, 2);
    prev = next;
  }
}
function disc(center, R, angle) {
  const [x, y, z] = center;
  // 色塊跟著轉角一起轉，才看得出盤子在轉動（原本色塊固定，只有半徑線在動）。
  for (let i = 0; i < 32; i++) {
    const a = angle + (i * TAU) / 32,
      b = angle + ((i + 1) * TAU) / 32;
    polygon(
      [
        [x, y, z],
        [x + R * Math.cos(a), y, z + R * Math.sin(a)],
        [x + R * Math.cos(b), y, z + R * Math.sin(b)]
      ],
      i % 4 < 2 ? '#9ab5ad' : '#c5d2bf',
      '#607a82'
    );
  }
  segment([x, y + 0.04, z], [x + R * Math.cos(angle), y + 0.04, z + R * Math.sin(angle)], '#a64f20', 4);
  sphere([x, y + 0.1, z], 0.13);
}
let opticsCache = null;
function spectralColor(lambda) {
  if (lambda < 440) return [(440 - lambda) / 60, 0, 1];
  if (lambda < 490) return [0, (lambda - 440) / 50, 1];
  if (lambda < 510) return [0, 1, (510 - lambda) / 20];
  if (lambda < 580) return [(lambda - 510) / 70, 1, 0];
  if (lambda < 645) return [1, (645 - lambda) / 65, 0];
  return [1, 0, 0];
}
// 1 m 棋盤格經寬度 w 的方框濾波後的亮度（0 深、1 淺）。光線追蹤場景用它畫地板：
// 格線不會鋸齒，遠處（w 大）自然淡成平均色，不會出現疊紋。
function filteredChecker(x, z, w) {
  w = Math.max(1e-3, w);
  const tri = p => {
    const f = v => Math.abs(((((v * 0.5) % 1) + 1) % 1) - 0.5);
    return (2 * (f(p - 0.5 * w) - f(p + 0.5 * w))) / w;
  };
  return 0.5 - 0.5 * tri(x) * tri(z);
}
// 依貼圖在畫面上的大小挑一張逐級減半的縮圖：canvas 縮小繪製不做 mipmap，細環／細紋會出現疊紋。
const textureMips = new WeakMap();
function textureForSize(texture, pixels) {
  let mips = textureMips.get(texture);
  if (!mips) textureMips.set(texture, (mips = [texture]));
  let level = 0;
  while (Math.min(mips[level].width, mips[level].height) > 2 * pixels && mips[level].width > 16) {
    if (!mips[level + 1]) {
      const prev = mips[level],
        next = document.createElement('canvas');
      next.width = Math.max(1, prev.width >> 1);
      next.height = Math.max(1, prev.height >> 1);
      const g = next.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(prev, 0, 0, next.width, next.height);
      mips.push(next);
    }
    level++;
  }
  return mips[level];
}
function texturedScreen(texture, corner, width, height, horizontal = [0, 0, 1]) {
  const corners = [
      corner,
      [corner[0] + horizontal[0] * width, corner[1] + horizontal[1] * width, corner[2] + horizontal[2] * width],
      [corner[0], corner[1] - height, corner[2]]
    ].map(project),
    full = texture;
  if (corners.every(Boolean)) {
    const span = Math.max(
      Math.hypot(corners[1].x - corners[0].x, corners[1].y - corners[0].y),
      Math.hypot(corners[2].x - corners[0].x, corners[2].y - corners[0].y)
    );
    texture = textureForSize(full, span);
  }
  const mesh = 6,
    tri = (world, uv) => {
      const p = world.map(project);
      if (p.some(x => !x)) return;
      primitives.push({
        depth: p.reduce((s, q) => s + q.d, 0) / 3,
        paint: () => {
          const [u, v, w] = uv,
            [a, b, c] = p,
            D = u[0] * (v[1] - w[1]) + v[0] * (w[1] - u[1]) + w[0] * (u[1] - v[1]),
            coef = key => [
              (a[key] * (v[1] - w[1]) + b[key] * (w[1] - u[1]) + c[key] * (u[1] - v[1])) / D,
              (a[key] * (w[0] - v[0]) + b[key] * (u[0] - w[0]) + c[key] * (v[0] - u[0])) / D,
              (a[key] * (v[0] * w[1] - w[0] * v[1]) +
                b[key] * (w[0] * u[1] - u[0] * w[1]) +
                c[key] * (u[0] * v[1] - v[0] * u[1])) /
                D
            ],
            X = coef('x'),
            Y = coef('y');
          ctx.save();
          ctx.beginPath();
          const mx = (a.x + b.x + c.x) / 3,
            my = (a.y + b.y + c.y) / 3,
            expand = p => {
              const dx = p.x - mx,
                dy = p.y - my,
                k = 1 + 0.8 / Math.max(1, Math.hypot(dx, dy));
              return [mx + dx * k, my + dy * k];
            };
          ctx.moveTo(...expand(a));
          ctx.lineTo(...expand(b));
          ctx.lineTo(...expand(c));
          ctx.closePath();
          ctx.clip();
          ctx.transform(X[0], Y[0], X[1], Y[1], X[2], Y[2]);
          ctx.drawImage(texture, 0, 0);
          ctx.restore();
        }
      });
    };
  const world = (u, v) => [
      corner[0] + horizontal[0] * width * u,
      corner[1] - height * v + horizontal[1] * width * u,
      corner[2] + horizontal[2] * width * u
    ],
    uv = (u, v) => [u * texture.width, v * texture.height];
  for (let i = 0; i < mesh; i++)
    for (let j = 0; j < mesh; j++) {
      const u = i / mesh,
        v = j / mesh,
        U = (i + 1) / mesh,
        V = (j + 1) / mesh;
      tri([world(u, v), world(U, v), world(U, V)], [uv(u, v), uv(U, v), uv(U, V)]);
      tri([world(u, v), world(U, V), world(u, V)], [uv(u, v), uv(U, V), uv(u, V)]);
    }
}
function opticsTexture() {
  if (opticsCache?.simulation === simulation) return opticsCache.texture;
  const texture = document.createElement('canvas');
  texture.width = 512;
  texture.height = 256;
  const g = texture.getContext('2d'),
    image = g.createImageData(texture.width, texture.height),
    color = spectralColor(params.lambda);
  for (let y = 0; y < texture.height; y++)
    for (let x = 0; x < texture.width; x++) {
      const z = ((2 * x) / (texture.width - 1) - 1) * params.span * 0.001,
        Y = (1 - (2 * y) / (texture.height - 1)) * params.span * 0.001,
        light = simulation.intensity(z, Y) ** 0.42,
        i = (y * texture.width + x) * 4;
      for (let c = 0; c < 3; c++) image.data[i + c] = 5 + Math.round(245 * color[c] * light);
      image.data[i + 3] = 255;
    }
  g.putImageData(image, 0, 0);
  opticsCache = { simulation, texture };
  return texture;
}
function bungeeMarkers(ruler) {
  const markers = simulation.markers || [],
    bounds = sceneBounds(),
    titles = {
      taut: '繩索首次拉直',
      elastic: params.c ? '彈力＝重力（不含阻尼）' : '彈力＝重力／合力為零',
      balance: '總拉力＝重力／合力為零',
      lowest: '首次最低點 · v = 0',
      rebound: '首次反彈最高點',
      ground: '抵達地面'
    };
  const compact = W < 580 || bounds.bottom - bounds.top < markers.length * 36;
  const cards = [];
  markers.forEach((event, i) => {
    const color = t >= event.t ? event.color : '#738c90';
    segment([-1, event.y, 0], [ruler + 3, event.y, 0], color, t >= event.t ? 2 : 1, true);
    segment([-0.5, event.y, 0], [0.5, event.y, 0], event.color, 3);
    if (compact) label([ruler + 4, event.y, 0], String(i + 1), color, 11);
    else {
      const pos = project([ruler + 3, event.y, 0]);
      if (pos) cards.push({ event, color, pos, y: pos.y - 16 });
    }
  });
  if (!cards.length) return;
  cards.sort((a, b) => a.y - b.y);
  const top = bounds.top + 2,
    bottom = bounds.bottom - 32;
  for (let i = 0; i < cards.length; i++) cards[i].y = Math.max(cards[i].y, i ? cards[i - 1].y + 36 : top);
  const overflow = Math.max(0, cards[cards.length - 1].y - bottom);
  for (const card of cards) card.y -= overflow;
  primitives.push({
    depth: -Infinity,
    paint: () => {
      const width = Math.min(255, W * 0.36),
        x = W - width - 14;
      ctx.textAlign = 'left';
      for (const card of cards) {
        const { event, color, pos, y } = card;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        ctx.lineTo(x, y + 16);
        ctx.stroke();
        ctx.fillStyle = '#edf5efed';
        ctx.fillRect(x, y, width, 32);
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 3, 32);
        ctx.font = '600 11px system-ui';
        ctx.fillText(titles[event.key], x + 9, y + 12);
        ctx.font = '10px system-ui';
        ctx.fillText(
          (t >= event.t ? '已達' : '預測') + ' · ' + event.y.toFixed(2) + ' m · ' + event.t.toFixed(2) + ' s',
          x + 9,
          y + 26
        );
      }
    }
  });
}
function apparatus(s) {
  const p = params,
    k = def.kind,
    r = Math.min(1.1, Math.max(0.3, scale * 0.014));
  switch (k) {
    case 'power-hoist':
      drawPowerHoist(s);
      break;
    case 'gravitation-g':
      drawGravitationG(s);
      break;
    case 'measurement-uncertainty':
      drawMeasurementUncertainty(s);
      break;
    case 'dimensional-analysis':
      drawDimensionalAnalysis(s);
      break;
    case 'sun-earth-moon':
      drawSunEarthMoon(s);
      break;
    case 'two-charges':
      drawTwoCharges(s);
      break;
    case 'bike-turn':
      drawBikeTurn(s);
      break;
    case 'projectile-explosion':
      drawProjectileExplosion(s);
      break;
    case 'recoiling-wedge':
      drawRecoilingWedge(s);
      break;
    case 'half-circle':
      drawHalfCircle(s);
      break;
    case 'pulled-spool':
      drawPulledSpool(s);
      break;
    case 'vertical-spring-pair':
      drawVerticalSpringPair(s);
      break;
    case 'damped-vertical':
      drawDampedVertical(s);
      break;
    case 'basic-waves':
      drawBasicWaves(s);
      break;
    case 'standing-waves':
      drawStandingWaves(s);
      break;
    case 'longitudinal-tube':
      drawLongitudinalTube(s);
      break;
    case 'resonance-column':
      drawResonanceColumn(s);
      break;
    case 'vacuum-bell':
      drawVacuumBell(s);
      break;
    case 'sound-speed':
      drawSoundSpeed(s);
      break;
    case 'echo':
      drawEcho(s);
      break;
    case 'doppler':
      drawDoppler(s);
      break;
    case 'diffraction-amplitudes':
      drawDiffractionAmplitudes(s);
      break;
    case 'optical-grating':
      drawOpticalGrating(s);
      break;
    case 'aperture-pattern':
      drawAperturePattern(s);
      break;
    case 'rgb-lights':
      drawRGBLights(s);
      break;
    case 'pv-path':
      drawPVPath(s);
      break;
    case 'magnetic-induction':
      drawMagneticInduction(s);
      break;
    case 'circuit-rc':
      drawCircuitRC(s);
      break;
    case 'blackbody-radiation':
      drawBlackbodyRadiation(s);
      break;
    case 'hydrogen-spectrum':
      drawHydrogenSpectrum(s);
      break;
    case 'radioactive-decay':
      drawRadioactiveDecay(s);
      break;
    case 'thin-film':
      drawThinFilm(s);
      break;
    case 'michelson':
      drawMichelson(s);
      break;
    case 'newton-rings':
      drawNewtonRings(s);
      break;
    case 'matter-wave':
      drawMatterWave(s);
      break;
    case 'parallel-capacitor':
      drawParallelCapacitor(s);
      break;
    case 'gauss-surface':
      drawGaussSurface(s);
      break;
    case 'quantum-well':
      drawQuantumWell(s);
      break;
    case 'hydrogen-orbitals':
      drawHydrogenOrbitals(s);
      break;
    case 'pn-junction':
      drawPnJunction(s);
      break;
    case 'emf-power':
      drawEmfPower(s);
      break;
    case 'rlc-resonance':
      drawRlcResonance(s);
      break;
    case 'eddy-current':
      drawEddyCurrent(s);
      break;
    case 'carnot-engine':
      drawCarnotEngine(s);
      break;
    case 'wire-magnetic-field':
      drawWireMagneticField(s);
      break;
    case 'cathode-ray':
      drawCathodeRay(s);
      break;
    case 'charge-landscape':
      drawChargeLandscape(s);
      break;
    case 'equipotential-mapping':
      drawEquipotentialMapping(s);
      break;
    case 'uniform-field-work':
      drawUniformFieldWork(s);
      break;
    case 'conductor-spheres':
      drawConductorSpheres(s);
      break;
    case 'dipole-torque':
      drawDipoleTorque(s);
      break;
    case 'magnet-field-lines':
      drawMagnetFieldLines(s);
      break;
    case 'powers-of-ten':
      drawPowersOfTen(s);
      break;
    case 'fundamental-forces':
      drawFundamentalForces(s);
      break;
    case 'energy-forms':
      drawEnergyForms(s);
      break;
    case 'vernier-micrometer':
      drawVernierMicrometer(s);
      break;
    case 'ticker-tape':
      drawTickerTape(s);
      break;
    case 'force-table':
      drawForceTable(s);
      break;
    case 'inertia-first-law':
      drawInertiaFirstLaw(s);
      break;
    case 'force-acceleration':
      drawForceAcceleration(s);
      break;
    case 'centripetal-stopper':
      drawCentripetalStopper(s);
      break;
    case 'impulse-ft':
      drawImpulseFt(s);
      break;
    case 'gas-laws':
      drawGasLaws(s);
      break;
    case 'ripple-tank':
      drawRippleTank(s);
      break;
    case 'beats':
      drawBeats(s);
      break;
    case 'melde-string':
      drawMeldeString(s);
      break;
    case 'tuning-fork-resonance':
      drawTuningForkResonance(s);
      break;
    case 'wheatstone-bridge':
      drawWheatstoneBridge(s);
      break;
    case 'kirchhoff-loops':
      drawKirchhoffLoops(s);
      break;
    case 'joule-heating':
      drawJouleHeating(s);
      break;
    case 'meter-conversion':
      drawMeterConversion(s);
      break;
    case 'internal-resistance':
      drawInternalResistance(s);
      break;
    case 'current-balance':
      drawCurrentBalance(s);
      break;
    case 'charged-particle':
      drawChargedParticle(s);
      break;
    case 'generator-transformer':
      drawGeneratorTransformer(s);
      break;
    case 'rutherford-scattering':
      drawRutherfordScattering(s);
      break;
    case 'nuclear-binding':
      drawNuclearBinding(s);
      break;
    case 'optical-polarizers':
      drawOpticalPolarizers(s);
      break;
    case 'hydrostatic-buoyancy':
      drawHydrostaticBuoyancy(s);
      break;
    case 'photoelectric':
      drawPhotoelectric(s);
      break;
    case 'millikan-oil-drop':
      drawMillikanOilDrop(s);
      break;
    case 'xray-bragg':
      drawXrayBragg(s);
      break;
    case 'em-wave':
      drawEmWave(s);
      break;
    case 'prism-dispersion':
      drawPrismDispersion(s);
      break;
    case 'optical-fiber':
      drawOpticalFiber(s);
      break;
    case 'waveplate':
      drawWaveplate(s);
      break;
    case 'electroscope':
      drawElectroscope(s);
      break;
    case 'floating-block-shm':
      drawFloatingBlock(s);
      break;
    case 'moon-earth':
      drawMoonEarth(s);
      break;
    case 'pendulum-angle-comparison':
      drawPendulumComparison(s);
      break;
    case 'celestial-sphere':
      drawCelestialSphere(s);
      break;
    case 'dolly-zoom':
      drawDollyZoom(s);
      break;
    case 'sun-earth':
      drawSunEarth(s);
      break;
    case 'rainbow':
      drawRainbow(s);
      break;
    case 'optical-instruments':
      drawOpticalInstruments(s);
      break;
    case 'optical-parallax':
      drawOpticalParallax(s);
      break;
    case 'half-lens':
      drawHalfLens(s);
      break;
    case 'dancing-image':
      drawDancingImage(s);
      break;
    case 'eye-lens':
      drawEyeLens(s);
      break;
    case 'fresnel':
      drawFresnel(s);
      break;
    case 'sphere-lens':
      drawSphereLens(s);
      break;
    case 'apparent-depth':
      drawApparentDepth(s);
      break;
    case 'straw-cup':
      drawStrawCup(s);
      break;
    case 'layered-refraction':
      drawLayeredRefraction(s);
      break;
    case 'refraction-cart':
      drawRefractionCart(s);
      break;
    case 'image-drawing':
      drawImageDrawing(s);
      break;
    case 'conic-mirror':
      drawConicMirror(s);
      break;
    case 'double-mirror':
      drawDoubleMirror(s);
      break;
    case 'shared-mirror':
      drawSharedMirror(s);
      break;
    case 'plane-mirror':
      drawPlaneMirror(s);
      break;
    case 'fourier-square':
      drawFourierSquare(s);
      break;
    case 'sound-elements':
      drawSoundElements(s);
      break;
    case 'violin-fourier':
      drawViolinFourier(s);
      break;
    case 'string-interface':
      drawStringInterface(s);
      break;
    case 'wave-polarization':
      drawWavePolarization(s);
      break;
    case 'wave-function':
      drawWaveFunction(s);
      break;
    case 'string-wave-energy':
      drawStringWaveEnergy(s);
      break;
    case 'two-source-interference':
      drawTwoSourceInterference(s);
      break;
    case 'adiabatic-pistons':
      drawAdiabaticPistons(s);
      break;
    case 'equipartition':
      drawEquipartition(s);
      break;
    case 'maxwell-distribution':
      drawMaxwellDistribution(s);
      break;
    case 'ideal-gas':
      drawIdealGas(s);
      break;
    case 'thermal-lattice':
      drawThermalLattice(s);
      break;
    case 'joule-experiment':
      drawJouleExperiment(s);
      break;
    case 'rough-bounce':
      drawRoughBounce(s);
      break;
    case 'ball-rod':
      drawBallRod(s);
      break;
    case 'spring-atwood':
      drawSpringAtwood(s);
      break;
    case 'coupled-oscillators':
      drawCoupledOscillators(s);
      break;
    case 'resonance-bank':
      drawResonanceBank(s);
      break;
    case 'falling-spring':
      drawFallingSpring(s);
      break;
    case 'spring-wire-cut':
      drawSpringWireCut(s);
      break;
    case 'wall-spring-pair':
      drawWallSpringPair(s);
      break;
    case 'projectile-cone':
      drawProjectileCone(s);
      break;
    case 'intercontinental':
      drawIntercontinental(s);
      break;
    case 'binary-stars':
      drawBinaryStars(s);
      break;
    case 'hole-table':
      drawHoleTable(s);
      break;
    case 'noninertial':
      drawNoninertial(s);
      break;
    case 'ring-ball':
      drawRingBall(s);
      break;
    case 'person-boat':
      drawPersonBoat(s);
      break;
    case 'conveyor-friction':
      drawConveyorFriction(s);
      break;
    case 'block-stack':
      drawBlockStack(s);
      break;
    case 'self-pull':
      drawSelfPull(s);
      break;
    case 'moving-atwood':
      drawMovingAtwood(s);
      break;
    case 'slip-or-tip':
      drawSlipOrTip(s);
      break;
    case 'vertical-spring':
      drawVerticalSpring(s);
      break;
    case 'belt-wheels':
      drawBeltWheels(s);
      break;
    case 'incline-shadow':
      drawInclineShadow(s);
      break;
    case 'optimal-projectile':
      drawOptimalProjectile(s);
      break;
    case 'shm-projection':
      drawShmProjection(s);
      break;
    case 'airplane-drop':
      drawAirplaneDrop(s);
      break;
    case 'safe-parabola':
      drawSafeParabola(s);
      break;
    case 'shoot-monkey':
      drawShootMonkey(s);
      break;
    case 'relative-motion':
      drawRelativeMotion(s);
      break;
    case 'accel-road':
      drawAccelerationRoad(s);
      break;
    case 'friction-bench':
      drawFrictionBench(s);
      break;
    case 'work-track':
      drawWorkTrack(s);
      break;
    case 'massive-spring':
      drawMassiveSpring(s);
      break;
    case 'bicycle':
      drawBicycleRide(s);
      break;
    case 'double-slit': {
      const color = spectralColor(p.lambda).map(c => Math.round(c * 255)),
        beam = 'rgb(' + color.join(',') + ')',
        gap = p.d * 0.004,
        a = p.a * 0.004,
        h = p.b * 0.004,
        beta = (p.rotation * Math.PI) / 180,
        sin = Math.sin(beta),
        cos = Math.cos(beta),
        tilt = (p.laserAngle * Math.PI) / 180,
        yaw = (p.screenYaw * Math.PI) / 180,
        sp = (u, v) => [simulation.screenX + u * Math.sin(yaw), v, u * Math.cos(yaw)],
        ap = (u, v, x = -2) => [x, 4 + u * sin + v * cos, u * cos - v * sin],
        holes = [
          [-gap / 2 - a / 2, -gap / 2 + a / 2],
          [gap / 2 - a / 2, gap / 2 + a / 2]
        ],
        rect = (u0, u1, v0, v1, fill = '#425965', x = -2) =>
          polygon([ap(u0, v0, x), ap(u0, v1, x), ap(u1, v1, x), ap(u1, v0, x)], fill, '#29444c');
      rect(-4, holes[0][0], -3, 3);
      rect(holes[0][1], holes[1][0], -3, 3);
      rect(holes[1][1], 4, -3, 3);
      for (const [z0, z1] of holes) {
        rect(z0, z1, -3, -h / 2);
        rect(z0, z1, h / 2, 3);
      }
      if (p.medium) {
        rect(holes[0][0], holes[0][1], -h / 2, h / 2, '#b5b0d4bb', -1.97);
        rect(holes[1][0], holes[1][1], -h / 2, h / 2, '#9dd4c3bb', -1.97);
        label(
          ap(0, h / 2 + 0.5),
          '兩片相位差 Δφ=' + ((simulation.platePhase * 180) / Math.PI).toFixed(1) + '°',
          '#72a99a',
          10
        );
      }
      box([-6, 4, -4 * Math.tan(tilt)], [1, 0.5, 0.5]);
      segment([-5.5, 4, -3.5 * Math.tan(tilt)], [-2, 4, 0], beam, 3);
      texturedScreen(opticsTexture(), sp(-4, 7), 8, 6, [Math.sin(yaw), 0, Math.cos(yaw)]);
      for (const u of [-gap / 2, gap / 2]) segment(ap(u, 0, -1.99), sp((s.probe_mm / p.span) * 4, 4), beam, 1, true);
      segment(sp((s.probe_mm / p.span) * 4, 1), sp((s.probe_mm / p.span) * 4, 7), '#ffffff90', 1);
      label(ap(0, 3.6), '雙狹縫 · 面內旋轉 ' + p.rotation + '°');
      label([simulation.screenX, 7.4, 0], '屏距 ' + p.L.toFixed(1) + ' m · λ ' + p.lambda + ' nm');
      label([-5.5, 5, 0], '入射傾角 ' + p.laserAngle.toFixed(2) + '°', '#628e9a', 10);
      label([simulation.screenX, 1, 0], '掃描 ' + s.probe_mm.toFixed(2) + ' mm', '#355461', 11);
      break;
    }
    case 'two-carts':
      drawPursuitRoad(s);
      break;
    case 'ball':
      drawVerticalThrow(s);
      break;
    case 'fall':
      drawTerminalFall(s);
      break;
    case 'bungee':
      drawBungeeBridge(s);
      break;
    case 'river':
      drawRiverCrossing(s);
      break;
    case 'incline':
      drawInclineBoard(s);
      break;
    case 'rolling':
      drawRollingRace(s);
      break;
    case 'pulley':
      drawAtwoodMachine(s);
      break;
    case 'table-pulley':
      drawTablePulley(s);
      break;
    case 'elevator':
      drawElevatorShaft(s);
      break;
    case 'track':
      drawEnergyTrack(s);
      break;
    case 'collision':
      drawCollisionRail(s);
      break;
    case 'collision2d':
      drawBilliards(s);
      break;
    case 'pair-spring':
      drawMassCenter(s);
      break;
    case 'skater':
      drawSpinningStool(s);
      break;
    case 'massive-pulley':
      drawMassivePulley(s);
      break;
    case 'ballistic':
      drawBallisticRig(s);
      break;
    case 'rocket':
      drawRocketBurn(s);
      break;
    case 'circle':
      drawCircularTable(s);
      break;
    case 'banked':
      drawBankedRoad(s);
      break;
    case 'conical':
      drawConicalRig(s);
      break;
    case 'vertical-circle':
      drawLoopTrack(s);
      break;
    case 'rotor':
      drawTorqueDisc(s);
      break;
    case 'lever':
      drawLeverRig(s);
      break;
    case 'spring':
      drawSpringTrack(s);
      break;
    case 'driven-motor':
      drawDrivenMotor(s);
      break;
    case 'pendulum':
      drawPendulumClock(s);
      break;
    case 'orbit':
      drawKeplerSectors(s);
      break;
  }
}
// 顯示選項：記錄場景繪製時實際讀過哪些勾選框；沒讀過的（例如近代物理沒有軌跡、合力）就隱藏，
// 避免面板列出對這個實驗沒有作用的選項。只在繪製期間記錄，其他程式讀取勾選狀態不算。
const displayOptionIds = ['trail', 'vectors', 'forces'];
let displayOptionUse = new Set(),
  trackDisplayOptions = false,
  displayOptionsWrapped = false,
  primaryMotionCache = null,
  displayOptionsTracked = false;
// 預設主體全程速度（或合力）都是 0 時（例如只上下振動的追蹤點沒有合力資料），不畫也不列該箭頭選項。
function primaryMotion() {
  if (!primaryMotionCache) {
    const any = key =>
      plotSamples.some(q => Math.hypot(q[key + 'x'] || 0, q[key + 'y'] || 0, q[key + 'z'] || 0) > 1e-9);
    primaryMotionCache = { v: any('v'), f: any('f') };
  }
  return primaryMotionCache;
}
function resetDisplayOptions() {
  displayOptionUse = new Set();
  primaryMotionCache = null;
  if (displayOptionsWrapped) return;
  displayOptionsWrapped = true;
  // 非瀏覽器環境（驗證器的簡化 DOM）沒有 HTMLInputElement：不追蹤，選項全部照常顯示。
  if (typeof HTMLInputElement === 'undefined') return;
  displayOptionsTracked = true;
  const base = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'checked');
  for (const id of displayOptionIds)
    Object.defineProperty($(id), 'checked', {
      configurable: true,
      get() {
        if (trackDisplayOptions) displayOptionUse.add(id);
        return base.get.call(this);
      },
      set(v) {
        base.set.call(this, v);
      }
    });
}
function syncDisplayOptions() {
  if (!displayOptionsTracked) return;
  for (const id of displayOptionIds) $(id).parentElement.hidden = !displayOptionUse.has(id);
  const arrows = displayOptionUse.has('vectors') || displayOptionUse.has('forces');
  $('helpArrows').hidden = !arrows && !displayOptionUse.has('trail');
  if ($('scaleNote').textContent.startsWith('速度箭頭：1 m/s')) $('scaleNote').hidden = !arrows;
  else $('scaleNote').hidden = false;
}
function render() {
  if (!displayOptionsWrapped) resetDisplayOptions();
  trackDisplayOptions = true;
  try {
    renderScene();
  } finally {
    trackDisplayOptions = false;
    syncDisplayOptions();
  }
}
// 軌跡：取樣間隔以 2 的次方隨目前時間放大，線段維持在 240 到 480 段。間隔加倍時舊的取樣時刻仍完全相同，
// 算過的位置直接重用，播放時每張畫面只需補算新的一兩點（多粒子模型算一次狀態很貴）。
let trailCache = { key: '', simulation: null, points: new Map() };
function trailPoints() {
  const key = JSON.stringify([params, $('referenceFrame').value, W, H]);
  if (trailCache.simulation !== simulation || trailCache.key !== key)
    trailCache = { key, simulation, points: new Map() };
  const cached = trailCache.points,
    out = [];
  let step = simulation.duration / 480;
  while (t / step < 240) step /= 2;
  for (let k = 0; k * step < t; k++) {
    const time = k * step;
    if (!cached.has(time)) cached.set(time, point(plotState(time)));
    out.push(cached.get(time));
  }
  out.push(point(stateAt(t)));
  return out;
}
function renderScene() {
  dirty = false;
  if (following) camera.target = point(stateAt(t));
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#9bbdcd');
  grad.addColorStop(0.6, '#d9e6df');
  grad.addColorStop(1, '#e9e7d4');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  updateCamera();
  primitives = [];
  const showGrid = $('grid').checked && !(simulation.hideGrid && simulation.hideGrid(params));
  const gridStep = nice(scale / 12),
    N = 9,
    // 移動參考系：地板格子對齊地面（世界）座標，跟著世界原點在參考系中的位置滑動，看起來像鏡頭跟著參考物移動。
    now = stateAt(t),
    ox = now.worldOriginX ?? 0,
    oz = now.worldOriginZ ?? 0,
    gx = Math.round((camera.target[0] - ox) / gridStep),
    gz = Math.round((camera.target[2] - oz) / gridStep),
    cx = ox + gx * gridStep,
    cz = oz + gz * gridStep,
    ground = now.groundY ?? Math.min(0, ...plotSamples.map(s => point(s)[1])) - scale * 0.02;
  const hideFloor = typeof simulation.hideFloor === 'function' ? simulation.hideFloor(params) : !!simulation.hideFloor;
  if (!hideFloor)
    for (let i = -N; i < N; i++)
      for (let j = -N; j < N; j++) {
        const x = cx + i * gridStep,
          z = cz + j * gridStep;
        polygon(
          [
            [x, ground, z],
            [x + gridStep, ground, z],
            [x + gridStep, ground, z + gridStep],
            [x, ground, z + gridStep]
          ],
          // 深淺依格子在世界中的位置決定；跟隨物體時地板範圍移動，顏色也不會翻轉。
          (((gx + i + gz + j) % 2) + 2) % 2 ? '#a7b8ae' : '#c5cfc0',
          showGrid ? '#7f9c9550' : null
        );
      }
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  primitives = [];
  if (showGrid) {
    for (let i = -4; i <= 4; i++) {
      const x = cx + i * gridStep;
      label([x, ground, cz], format(x - ox) + ' ' + (simulation.displayLengthUnit || 'm'), '#45636a', 10, true);
    }
    const len = Math.min(4, scale * 0.1);
    arrow([0, ground, 0], [len, ground, 0], '#b66555', 'x');
    arrow([0, ground, 0], [0, ground + len, 0], '#657eb2', 'y');
    arrow([0, ground, 0], [0, ground, len], '#5c8d74', 'z');
  }
  const hidePrimary =
    simulation.hidePrimary || def.kind === 'belt-wheels' || (def.kind === 'shm-projection' && !params.showX);
  if (!hidePrimary && !['rotor', 'lever', 'skater'].includes(def.kind) && $('trail').checked && t > 0) {
    const pts = trailPoints();
    for (let i = 1; i < pts.length; i++) segment(pts[i - 1], pts[i], colors.orange, 2.5);
  }
  const s = stateAt(t);
  apparatus(s);
  if (typeof drawAnnotations === 'function') drawAnnotations();
  // 主要物體的速度與受力箭頭從物體中心畫起，畫在物體之上才不會被遮住。
  const beforeArrows = primitives.length;
  const pos = point(s);
  if (!hidePrimary && !['rotor', 'lever'].includes(def.kind) && primaryMotion().v && $('vectors').checked)
    arrow(
      pos,
      [pos[0] + s.vx * velocityScale, pos[1] + s.vy * velocityScale, pos[2] + s.vz * velocityScale],
      quantityColors.velocity,
      'v'
    );
  // 受力分解：定義了 forceParts 的實驗改畫各分力與合力（位置由定義決定），不再畫預設的 ΣF。
  if (def.forceParts && $('forces').checked)
    for (const f of def.forceParts(s, params)) {
      const at = f.at || pos;
      if (Math.hypot(...f.v) * forceScale > 0.05)
        arrow(
          at,
          at.map((v, j) => v + f.v[j] * forceScale),
          f.net ? quantityColors.force : f.color,
          f.label
        );
    }
  else if (!hidePrimary && !['rotor', 'lever'].includes(def.kind) && primaryMotion().f && $('forces').checked)
    arrow(
      pos,
      [pos[0] + s.fx * forceScale, pos[1] + s.fy * forceScale, pos[2] + s.fz * forceScale],
      quantityColors.force,
      'ΣF'
    );
  for (const item of primitives.slice(beforeArrows)) if (item.depth > scale * 0.01) item.depth *= 1e-3;
  primitives.sort((a, b) => b.depth - a.depth);
  for (const item of primitives) item.paint();
  if (typeof drawMeasure === 'function') drawMeasure();
  const base = axisGizmoCenter(),
    r = 19;
  ctx.fillStyle = '#f1f6efbd';
  ctx.beginPath();
  ctx.arc(base[0], base[1], 28, 0, TAU);
  ctx.fill();
  for (const [a, name, color] of [
    [[1, 0, 0], 'x', '#a65849'],
    [[0, 1, 0], 'y', '#4e70ac'],
    [[0, 0, 1], 'z', '#467a59']
  ]) {
    const dx = dot(a, right) * r,
      dy = -dot(a, up) * r;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(...base);
    ctx.lineTo(base[0] + dx, base[1] + dy);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = 'bold 10px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(name, base[0] + dx * 1.3, base[1] + dy * 1.3 + 3);
  }
  drawPlot();
}
