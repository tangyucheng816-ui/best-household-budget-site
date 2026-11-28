// HomeLedger charts: small SVG charts drawn from the store's figures.
//
// No library, no network — two pure functions that take numbers in and
// return SVG strings. Every chart carries a title and an aria-label so a
// screen reader gets the same figures the picture shows.

const Charts = (function () {
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function money(n) {
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  // A donut of one month's spending by category. slices: [{label, value, color}].
  function donut(slices, total) {
    const size = 220;
    const cx = size / 2;
    const cy = size / 2;
    const r = 78;
    const inner = 52;
    const shown = slices.filter((s) => s.value > 0).sort((a, b) => b.value - a.value);
    const sum = shown.reduce((s, x) => s + x.value, 0) || 1;
    let angle = -Math.PI / 2;
    const paths = shown
      .map((s) => {
        const frac = s.value / sum;
        const a0 = angle;
        const a1 = angle + frac * Math.PI * 2;
        angle = a1;
        const large = frac > 0.5 ? 1 : 0;
        const x0 = cx + r * Math.cos(a0);
        const y0 = cy + r * Math.sin(a0);
        const x1 = cx + r * Math.cos(a1);
        const y1 = cy + r * Math.sin(a1);
        const xi1 = cx + inner * Math.cos(a1);
        const yi1 = cy + inner * Math.sin(a1);
        const xi0 = cx + inner * Math.cos(a0);
        const yi0 = cy + inner * Math.sin(a0);
        return '<path d="M ' + x0.toFixed(1) + ' ' + y0.toFixed(1) + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' L ' + xi1.toFixed(1) + ' ' + yi1.toFixed(1) + ' A ' + inner + ' ' + inner + ' 0 ' + large + ' 0 ' + xi0.toFixed(1) + ' ' + yi0.toFixed(1) + ' Z" fill="' + s.color + '"><title>' + esc(s.label) + ': ' + money(s.value) + '</title></path>';
      })
      .join('');
    const legend = shown
      .map(
        (s) =>
          '<li><span class="swatch" style="background:' +
          s.color +
          '"></span>' +
          esc(s.label) +
          ' <b>' +
          money(s.value) +
          '</b> <span class="muted">' +
          Math.round((s.value / sum) * 100) +
          '%</span></li>',
      )
      .join('');
    const label = shown.map((s) => s.label + ' ' + money(s.value)).join(', ');
    return (
      '<div class="donut-wrap"><svg viewBox="0 0 ' +
      size +
      ' ' +
      size +
      '" role="img" aria-label="Spending by category: ' +
      esc(label) +
      '">' +
      paths +
      '<text x="' +
      cx +
      '" y="' +
      (cy - 6) +
      '" class="donut-total">' +
      money(total) +
      '</text><text x="' +
      cx +
      '" y="' +
      (cy + 14) +
      '" class="donut-caption">spent</text></svg>' +
      '<ul class="legend">' +
      legend +
      '</ul></div>'
    );
  }

  // Grouped bars: income beside spending for each month.
  // rows: [{label, income, spent}].
  function bars(rows) {
    const w = 560;
    const h = 220;
    const padL = 44;
    const padB = 28;
    const padT = 12;
    const max = Math.max.apply(
      null,
      rows.map((r) => Math.max(r.income, r.spent)),
    ) * 1.08;
    const plotW = w - padL - 8;
    const plotH = h - padT - padB;
    const groupW = plotW / rows.length;
    const barW = Math.min(26, (groupW - 18) / 2);
    const y = (v) => padT + plotH - (v / max) * plotH;
    const grid = [0.25, 0.5, 0.75, 1]
      .map((f) => {
        const gy = padT + plotH - f * plotH;
        return '<line x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (w - 8) + '" y2="' + gy.toFixed(1) + '" class="grid"/><text x="' + (padL - 6) + '" y="' + (gy + 4).toFixed(1) + '" class="axis">' + money(max * f) + '</text>';
      })
      .join('');
    const rects = rows
      .map((r, i) => {
        const gx = padL + i * groupW + (groupW - barW * 2 - 6) / 2;
        return (
          '<rect x="' +
          gx.toFixed(1) +
          '" y="' +
          y(r.income).toFixed(1) +
          '" width="' +
          barW +
          '" height="' +
          (y(0) - y(r.income)).toFixed(1) +
          '" rx="3" class="bar-income"><title>' +
          esc(r.label) +
          ' income ' +
          money(r.income) +
          '</title></rect>' +
          '<rect x="' +
          (gx + barW + 6).toFixed(1) +
          '" y="' +
          y(r.spent).toFixed(1) +
          '" width="' +
          barW +
          '" height="' +
          (y(0) - y(r.spent)).toFixed(1) +
          '" rx="3" class="bar-spent"><title>' +
          esc(r.label) +
          ' spent ' +
          money(r.spent) +
          '</title></rect>' +
          '<text x="' +
          (gx + barW + 3).toFixed(1) +
          '" y="' +
          (h - 8) +
          '" class="axis axis-x">' +
          esc(r.label) +
          '</text>'
        );
      })
      .join('');
    const label = rows.map((r) => r.label + ': income ' + money(r.income) + ', spent ' + money(r.spent)).join('; ');
    return (
      '<svg viewBox="0 0 ' +
      w +
      ' ' +
      h +
      '" role="img" aria-label="Income and spending by month: ' +
      esc(label) +
      '">' +
      grid +
      rects +
      '<line x1="' +
      padL +
      '" y1="' +
      y(0).toFixed(1) +
      '" x2="' +
      (w - 8) +
      '" y2="' +
      y(0).toFixed(1) +
      '" class="axis-line"/></svg>' +
      '<p class="chart-key"><span class="key-income"></span> Income &nbsp; <span class="key-spent"></span> Spent (not counting savings)</p>'
    );
  }

  return { donut, bars };
})();
