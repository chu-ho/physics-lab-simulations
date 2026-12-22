'use strict';
function updatePlotMode() {
  const position = Boolean(
    (simulation?.positionPlot && $('plotMode').value === 'position') ||
      (simulation?.phasePlot && $('plotMode').value === 'phase') ||
      (simulation?.histogramPlot && $('plotMode').value === 'distribution') ||
      (simulation?.barPlot && $('plotMode').value === 'bars')
  );
  $('plotMetricChoice').hidden = position;
  dirty = true;
}
function drawEnergyPositionPlot(g, w, h, diagram, state) {
  if (diagram.scopeLabel) $('plotScope').textContent = diagram.scopeLabel;
  else if (diagram.dynamic) $('plotScope').textContent = '— 目前時間的空間分布　● 追蹤位置';
  const series = diagram.series.filter(s => !s.visible || s.visible()),
    value = (s, x) => s.value(x, state),
    yUnit = diagram.yUnit ?? 'J',
    title = diagram.title || (yUnit === 'J' ? '能量對位置' : '數值對' + diagram.label);
  const N = 200,
    values = Array.from({ length: N + 1 }, (_, i) => diagram.min + ((diagram.max - diagram.min) * i) / N),
    high = Math.max(1e-12, ...values.flatMap(x => series.map(s => value(s, x))).filter(Number.isFinite)),
    low = Math.min(0, ...values.flatMap(x => series.map(s => value(s, x))).filter(Number.isFinite)),
    range = high - low || 1,
    left = 43,
    right = w - 10,
    top = 23,
    bottom = h - 19,
    min = low - range * 0.05,
    max = high + range * 0.08;
  const px = x => left + ((right - left) * (x - diagram.min)) / (diagram.max - diagram.min),
    py = v => bottom - ((v - min) / (max - min)) * (bottom - top),
    current = state[diagram.key];
  $('plotLabel').textContent = yUnit ? title + ' / ' + yUnit : title;
  $('plot').setAttribute(
    'aria-label',
    `${title}圖，橫軸${diagram.label} ${diagram.unit}，目前位置 ${format(current)}；` +
      series.map(s => s.label + ' ' + format(value(s, current)) + ' ' + yUnit).join('，')
  );
  g.font = '9px system-ui';
  g.textAlign = 'right';
  g.fillStyle = '#c1d1d7';
  g.fillText(format(high), left - 4, top + 5);
  g.fillText(format(low), left - 4, bottom);
  g.textAlign = 'left';
  g.fillText(format(diagram.min), left, bottom + 13);
  g.textAlign = 'right';
  g.fillText(format(diagram.max) + ' ' + diagram.unit, right, bottom + 13);
  g.strokeStyle = '#546c76';
  g.lineWidth = 0.6;
  g.beginPath();
  g.moveTo(left, top);
  g.lineTo(left, bottom);
  g.lineTo(right, bottom);
  g.stroke();
  series.forEach((curve, index) => {
    g.strokeStyle = curve.color;
    g.lineWidth = 1.5;
    g.beginPath();
    let connected = false;
    values.forEach((x, i) => {
      const y = value(curve, x);
      if (!Number.isFinite(y)) {
        connected = false;
        return;
      }
      if (connected && !curve.breakBetween?.(values[i - 1], x)) g.lineTo(px(x), py(y));
      else g.moveTo(px(x), py(y));
      connected = true;
    });
    g.stroke();
    g.fillStyle = curve.color;
    g.textAlign = 'left';
    g.fillText(curve.label, left + (index * (right - left)) / series.length, 11);
    const currentValue = value(curve, current);
    if (Number.isFinite(currentValue)) {
      g.beginPath();
      g.arc(px(current), py(currentValue), 3, 0, TAU);
      g.fill();
    }
  });
  g.strokeStyle = '#ffb36b80';
  g.lineWidth = 1;
  g.setLineDash([3, 3]);
  g.beginPath();
  g.moveTo(px(current), top);
  g.lineTo(px(current), bottom);
  g.stroke();
  g.setLineDash([]);
}

function drawPhasePlot(g, w, h, diagram, state) {
  const left = 48,
    right = w - 12,
    top = 20,
    bottom = h - 23,
    xs = plotSamples.map(s => s[diagram.xKey]),
    ys = plotSamples.map(s => s[diagram.yKey]),
    bound = Math.max(1e-6, ...xs.map(Math.abs), ...ys.map(Math.abs)) * 1.12,
    px = x => left + ((x + bound) / (2 * bound)) * (right - left),
    py = y => bottom - ((y + bound) / (2 * bound)) * (bottom - top);
  $('plotLabel').textContent = diagram.yLabel + ' 對 ' + diagram.xLabel + ' / ' + diagram.unit;
  $('plot').setAttribute(
    'aria-label',
    '左右位移相圖，橫軸' +
      diagram.xLabel +
      '，縱軸' +
      diagram.yLabel +
      '，單位' +
      diagram.unit +
      '；目前 ' +
      format(state[diagram.xKey]) +
      ', ' +
      format(state[diagram.yKey])
  );
  g.strokeStyle = '#546c76';
  g.lineWidth = 0.6;
  g.beginPath();
  g.moveTo(left, py(0));
  g.lineTo(right, py(0));
  g.moveTo(px(0), top);
  g.lineTo(px(0), bottom);
  g.stroke();
  g.strokeStyle = '#8ee0c0';
  g.lineWidth = 1.5;
  g.beginPath();
  plotSamples.forEach((s, i) =>
    i ? g.lineTo(px(s[diagram.xKey]), py(s[diagram.yKey])) : g.moveTo(px(s[diagram.xKey]), py(s[diagram.yKey]))
  );
  g.stroke();
  g.fillStyle = '#ffb36b';
  g.beginPath();
  g.arc(px(state[diagram.xKey]), py(state[diagram.yKey]), 3, 0, TAU);
  g.fill();
  g.fillStyle = '#c1d1d7';
  g.font = '10px system-ui';
  g.textAlign = 'left';
  g.fillText(diagram.yLabel + ' / ' + diagram.unit, left, 11);
  g.textAlign = 'right';
  g.fillText(diagram.xLabel + ' / ' + diagram.unit, right, h - 3);
  g.fillText(format(bound), left - 3, top + 8);
  g.fillText(format(-bound), left - 3, bottom);
}

function drawHistogramPlot(g, w, h, data) {
  $('plotScope').textContent = '柱／實線：當前樣本　虛線：理論';
  const left = 48,
    right = w - 12,
    top = 25,
    bottom = h - 23,
    points = Array.from({ length: 201 }, (_, i) => data.min + ((data.max - data.min) * i) / 200),
    high = Math.max(1e-30, ...data.series.flatMap(s => [...s.bins, ...points.map(x => s.theory(x))])) * 1.12,
    px = x => left + ((x - data.min) / (data.max - data.min)) * (right - left),
    py = y => bottom - (y / high) * (bottom - top);
  $('plotLabel').textContent = data.xLabel + '機率密度 / ' + data.densityUnit;
  $('plot').setAttribute(
    'aria-label',
    '樣本分布與理論，' +
      data.xLabel +
      ' ' +
      data.unit +
      '，樣本數' +
      data.N +
      '，' +
      data.series.map(s => s.label).join('、')
  );
  g.strokeStyle = '#546c76';
  g.lineWidth = 0.6;
  g.beginPath();
  g.moveTo(left, top);
  g.lineTo(left, bottom);
  g.lineTo(right, bottom);
  g.stroke();
  for (let j = 0; j < data.series.length; j++) {
    const s = data.series[j];
    g.fillStyle = s.color + '55';
    g.strokeStyle = s.color;
    g.lineWidth = 1.3;
    if (data.series.length === 1)
      s.bins.forEach((v, i) =>
        g.fillRect(
          px(data.min + i * data.width),
          py(v),
          Math.max(1, px(data.min + (i + 1) * data.width) - px(data.min + i * data.width) - 1),
          bottom - py(v)
        )
      );
    g.beginPath();
    s.bins.forEach((v, i) =>
      i
        ? g.lineTo(px(data.min + (i + 0.5) * data.width), py(v))
        : g.moveTo(px(data.min + (i + 0.5) * data.width), py(v))
    );
    g.stroke();
    g.setLineDash([4, 3]);
    g.beginPath();
    points.forEach((x, i) => (i ? g.lineTo(px(x), py(s.theory(x))) : g.moveTo(px(x), py(s.theory(x)))));
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = s.color;
    g.font = '10px system-ui';
    g.textAlign = 'left';
    g.fillText(s.label, left + (j * (right - left)) / data.series.length, 12);
  }
  g.fillStyle = '#c1d1d7';
  g.textAlign = 'right';
  g.fillText(high < 0.01 ? high.toExponential(2) : format(high), left - 4, top + 7);
  g.textAlign = 'left';
  g.fillText(format(data.min), left, bottom + 14);
  g.textAlign = 'right';
  g.fillText(format(data.max) + ' ' + data.unit, right, bottom + 14);
}

function drawBarPlot(g, w, h, data) {
  const left = 43,
    right = w - 10,
    top = 24,
    bottom = h - 22,
    high = Math.max(1e-12, ...data.values, ...data.expected) * 1.2,
    step = (right - left) / data.values.length,
    py = v => bottom - (v / high) * (bottom - top);
  $('plotLabel').textContent = data.title + ' / ' + data.unit;
  $('plotScope').textContent = '柱：目前系綜　虛線：理論';
  $('plot').setAttribute(
    'aria-label',
    '模式能量比較，' + data.labels.map((label, i) => label + ' ' + format(data.values[i]) + ' ' + data.unit).join('，')
  );
  g.strokeStyle = '#546c76';
  g.lineWidth = 0.6;
  g.beginPath();
  g.moveTo(left, top);
  g.lineTo(left, bottom);
  g.lineTo(right, bottom);
  g.stroke();
  for (let i = 0; i < data.values.length; i++) {
    const x = left + (i + 0.15) * step,
      bw = 0.7 * step;
    g.fillStyle = i < 3 ? '#73bdb6' : i === 3 ? '#bc96cc' : '#e0ac70';
    g.fillRect(x, py(data.values[i]), bw, bottom - py(data.values[i]));
    g.setLineDash([3, 3]);
    g.strokeStyle = '#ecce94';
    g.beginPath();
    g.moveTo(x, py(data.expected[i]));
    g.lineTo(x + bw, py(data.expected[i]));
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#c1d1d7';
    g.textAlign = 'center';
    g.font = '10px system-ui';
    g.fillText(data.labels[i], x + bw / 2, bottom + 14);
    g.fillText(format(data.values[i]), x + bw / 2, py(data.values[i]) - 4);
  }
  g.textAlign = 'right';
  g.fillText(format(high), left - 4, top + 6);
}
