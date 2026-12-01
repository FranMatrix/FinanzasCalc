(() => {
  'use strict';

  const LANG = document.documentElement.lang && document.documentElement.lang.toLowerCase().startsWith('en') ? 'en' : 'es';

  const CURRENCIES = {
    USD: { locale: 'en-US', currency: 'USD', symbol: '$' },
    EUR: { locale: 'es-ES', currency: 'EUR', symbol: '€' },
    ARS: { locale: 'es-AR', currency: 'ARS', symbol: '$' },
    MXN: { locale: 'es-MX', currency: 'MXN', symbol: '$' },
    COP: { locale: 'es-CO', currency: 'COP', symbol: '$' },
    CLP: { locale: 'es-CL', currency: 'CLP', symbol: '$' },
    PEN: { locale: 'es-PE', currency: 'PEN', symbol: 'S/' },
    GBP: { locale: 'en-GB', currency: 'GBP', symbol: '£' }
  };

  const I18N = {
    es: {
      year: 'Año',
      yearPrefix: 'Año ',
      contributed: 'Capital aportado',
      interest: 'Intereses',
      totalBalance: 'Balance total',
      realBalance: 'Poder real (ajust. inflación)',
      annualDeposit: 'Aporte anual',
      annualInterest: 'Interés del año',
      purchasingPower: 'Poder de compra real',
      futureCost: 'Costo futuro equiv.',
      lossPct: 'Pérdida acumulada',
      copied: '¡Enlace copiado!',
      copyLink: 'Compartir simulación',
      emailCopied: '¡Correo copiado!',
      copyEmail: 'Copiar correo',
      goalAlreadyMet: (proj) => `Tu ahorro inicial con rendimientos ya supera la meta. Proyección estimada al plazo: ${proj}.`,
      freqNames: { 365: 'Diaria (365/año)', 12: 'Mensual (12/año)', 4: 'Trimestral (4/año)', 2: 'Semestral (2/año)', 1: 'Anual (1/año)' },
      mailNotice: 'Se abrirá tu aplicación de correo para enviar el mensaje a fraanbusiness1@gmail.com.'
    },
    en: {
      year: 'Year',
      yearPrefix: 'Yr ',
      contributed: 'Principal contributed',
      interest: 'Interest earned',
      totalBalance: 'Total balance',
      realBalance: 'Real value (inflation-adj.)',
      annualDeposit: 'Annual deposit',
      annualInterest: 'Annual interest',
      purchasingPower: 'Real purchasing power',
      futureCost: 'Future equivalent cost',
      lossPct: 'Cumulative loss',
      copied: 'Link copied!',
      copyLink: 'Share simulation',
      emailCopied: 'Email copied!',
      copyEmail: 'Copy email',
      goalAlreadyMet: (proj) => `Your initial savings plus interest already exceeds your goal. Projected ending balance: ${proj}.`,
      freqNames: { 365: 'Daily (365/yr)', 12: 'Monthly (12/yr)', 4: 'Quarterly (4/yr)', 2: 'Semi-annual (2/yr)', 1: 'Annual (1/yr)' },
      mailNotice: 'Your default email app will open to send your message to fraanbusiness1@gmail.com.'
    }
  };

  const T = I18N[LANG];
  const STORAGE_KEY = 'fc_currency';
  let currentCurrency = localStorage.getItem(STORAGE_KEY) || 'USD';
  if (!CURRENCIES[currentCurrency]) currentCurrency = 'USD';

  function formatMoney(num) {
    const cfg = CURRENCIES[currentCurrency];
    const locale = currentCurrency === 'EUR' && LANG === 'en' ? 'en-IE' : cfg.locale;
    const zeroDecimal = currentCurrency === 'CLP';
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: cfg.currency,
      useGrouping: 'always',
      minimumFractionDigits: zeroDecimal ? 0 : 2,
      maximumFractionDigits: zeroDecimal ? 0 : 2
    }).format(Number.isFinite(num) ? num : 0);
  }

  function compactMoney(num) {
    const cfg = CURRENCIES[currentCurrency];
    const abs = Math.abs(num);
    if (abs >= 1e6) return `${cfg.symbol}${(num / 1e6).toFixed(1)}M`;
    if (abs >= 1e3) return `${cfg.symbol}${(num / 1e3).toFixed(0)}k`;
    return `${cfg.symbol}${Math.round(num)}`;
  }

  function clamp(val, min, max) {
    if (!Number.isFinite(val)) return min;
    return Math.min(max, Math.max(min, val));
  }

  function readFloat(id, min = 0, max = 1e12, fallback = 0) {
    const el = document.getElementById(id);
    if (!el) return fallback;
    const parsed = parseFloat(el.value);
    if (!Number.isFinite(parsed)) return fallback;
    return clamp(parsed, min, max);
  }

  function readInt(id, min = 1, max = 100, fallback = 1) {
    const el = document.getElementById(id);
    if (!el) return fallback;
    const parsed = parseInt(el.value, 10);
    if (!Number.isFinite(parsed)) return fallback;
    return clamp(parsed, min, max);
  }

  function setupCurrencySelector(onChange) {
    const select = document.getElementById('currency-select');
    if (!select) return;
    select.value = currentCurrency;
    select.addEventListener('change', () => {
      if (CURRENCIES[select.value]) {
        currentCurrency = select.value;
        localStorage.setItem(STORAGE_KEY, currentCurrency);
        onChange();
      }
    });
  }

  function applyQueryParams(inputIds) {
    const params = new URLSearchParams(window.location.search);
    if (params.has('cur') && CURRENCIES[params.get('cur')]) {
      currentCurrency = params.get('cur');
      localStorage.setItem(STORAGE_KEY, currentCurrency);
      const sel = document.getElementById('currency-select');
      if (sel) sel.value = currentCurrency;
    }
    inputIds.forEach((id) => {
      if (params.has(id)) {
        const el = document.getElementById(id);
        if (el) el.value = params.get(id);
      }
    });
  }

  function setupShareButton(inputIds) {
    const btn = document.getElementById('share-btn');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const url = new URL(window.location.href);
      url.search = '';
      url.searchParams.set('cur', currentCurrency);
      inputIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) url.searchParams.set(id, el.value);
      });
      const copyText = url.toString();
      const finish = () => {
        btn.textContent = T.copied;
        setTimeout(() => { btn.textContent = T.copyLink; }, 2000);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(copyText).then(finish).catch(() => {
          window.history.replaceState(null, '', url.toString());
          finish();
        });
      } else {
        window.history.replaceState(null, '', url.toString());
        finish();
      }
    });
  }

  function updateRangeFill(slider) {
    const min = parseFloat(slider.min) || 0;
    const max = parseFloat(slider.max) || 100;
    const val = parseFloat(slider.value);
    const pct = max > min ? clamp(((val - min) / (max - min)) * 100, 0, 100) : 0;
    slider.style.setProperty('--pct', `${pct}%`);
  }

  function bindAutoCalc(inputIds, calcFn) {
    const sliders = document.querySelectorAll('input[type="range"][data-sync]');
    sliders.forEach((slider) => {
      const target = document.getElementById(slider.dataset.sync);
      if (!target) return;
      const initialVal = parseFloat(target.value);
      if (Number.isFinite(initialVal)) {
        slider.value = clamp(initialVal, parseFloat(slider.min), parseFloat(slider.max));
      }
      updateRangeFill(slider);
      slider.addEventListener('input', () => {
        target.value = slider.value;
        updateRangeFill(slider);
        calcFn();
      });
      target.addEventListener('input', () => {
        const v = parseFloat(target.value);
        if (Number.isFinite(v)) {
          slider.value = clamp(v, parseFloat(slider.min), parseFloat(slider.max));
          updateRangeFill(slider);
        }
      });
    });

    inputIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', calcFn);
      el.addEventListener('change', calcFn);
    });
  }

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
  }

  /**
   * Renders a responsive, interactive multi-series SVG line/area chart.
   * series: [{ key, label, color, fill }]
   */
  function renderChart(containerId, rows, series) {
    const wrap = document.getElementById(containerId);
    if (!wrap || !rows.length) return;

    const W = 640;
    const H = 250;
    const pad = { top: 16, right: 16, bottom: 28, left: 60 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    let maxVal = 0;
    rows.forEach((r) => {
      series.forEach((s) => {
        if (r[s.key] > maxVal) maxVal = r[s.key];
      });
    });
    if (maxVal <= 0) maxVal = 100;
    maxVal *= 1.08;

    const xAt = (i) => {
      if (rows.length === 1) return pad.left + plotW / 2;
      return pad.left + (i / (rows.length - 1)) * plotW;
    };
    const yAt = (val) => pad.top + plotH - (val / maxVal) * plotH;

    wrap.innerHTML = '';
    const svg = createSvgEl('svg', {
      viewBox: `0 0 ${W} ${H}`,
      class: 'chart-svg',
      role: 'img',
      'aria-label': T.totalBalance
    });

    // Horizontal gridlines & Y labels
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const val = (maxVal / ticks) * i;
      const y = yAt(val);
      svg.appendChild(createSvgEl('line', {
        x1: pad.left, y1: y, x2: W - pad.right, y2: y,
        stroke: '#334155', 'stroke-width': 1, 'stroke-dasharray': i === 0 ? '' : '3 3'
      }));
      const txt = createSvgEl('text', {
        x: pad.left - 8, y: y + 4,
        fill: '#94a3b8', 'font-size': 11, 'text-anchor': 'end'
      });
      txt.textContent = compactMoney(val);
      svg.appendChild(txt);
    }

    // X-axis year labels (max ~7 labels)
    const step = Math.max(1, Math.ceil(rows.length / 7));
    rows.forEach((r, i) => {
      if (i === 0 || i === rows.length - 1 || i % step === 0) {
        const txt = createSvgEl('text', {
          x: xAt(i), y: H - 6,
          fill: '#94a3b8', 'font-size': 11, 'text-anchor': 'middle'
        });
        txt.textContent = `${T.yearPrefix}${r.year}`;
        svg.appendChild(txt);
      }
    });

    // Area & line paths
    series.forEach((s) => {
      const pts = rows.map((r, i) => `${xAt(i).toFixed(1)},${yAt(r[s.key]).toFixed(1)}`);
      if (s.fill && rows.length > 1) {
        const areaD = `M ${xAt(0).toFixed(1)},${yAt(0).toFixed(1)} L ${pts.join(' L ')} L ${xAt(rows.length - 1).toFixed(1)},${yAt(0).toFixed(1)} Z`;
        svg.appendChild(createSvgEl('path', { d: areaD, fill: s.fill }));
      }
      if (rows.length > 1) {
        svg.appendChild(createSvgEl('path', {
          d: `M ${pts.join(' L ')}`,
          fill: 'none', stroke: s.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round'
        }));
      } else {
        svg.appendChild(createSvgEl('circle', {
          cx: xAt(0), cy: yAt(rows[0][s.key]), r: 5, fill: s.color
        }));
      }
    });

    // Hover crosshair & dots
    const hoverLine = createSvgEl('line', {
      x1: 0, y1: pad.top, x2: 0, y2: pad.top + plotH,
      stroke: '#94a3b8', 'stroke-width': 1, 'stroke-dasharray': '3 3',
      visibility: 'hidden'
    });
    svg.appendChild(hoverLine);

    const hoverDots = series.map((s) => {
      const c = createSvgEl('circle', { cx: 0, cy: 0, r: 4.5, fill: s.color, stroke: '#0f172a', 'stroke-width': 2, visibility: 'hidden' });
      svg.appendChild(c);
      return c;
    });

    const tooltip = document.createElement('div');
    tooltip.className = 'chart-tooltip';
    wrap.appendChild(svg);
    wrap.appendChild(tooltip);

    const overlay = createSvgEl('rect', {
      x: pad.left, y: pad.top, width: plotW, height: plotH,
      fill: 'transparent', style: 'cursor: crosshair;'
    });
    svg.appendChild(overlay);

    const showAt = (clientX) => {
      const rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      const svgX = ((clientX - rect.left) / rect.width) * W;
      const ratio = clamp((svgX - pad.left) / plotW, 0, 1);
      const idx = rows.length === 1 ? 0 : Math.round(ratio * (rows.length - 1));
      const row = rows[idx];
      const cx = xAt(idx);

      hoverLine.setAttribute('x1', cx);
      hoverLine.setAttribute('x2', cx);
      hoverLine.setAttribute('visibility', 'visible');

      series.forEach((s, si) => {
        hoverDots[si].setAttribute('cx', cx);
        hoverDots[si].setAttribute('cy', yAt(row[s.key]));
        hoverDots[si].setAttribute('visibility', 'visible');
      });

      tooltip.innerHTML = `<strong>${T.year} ${row.year}</strong>` +
        series.map((s) => `<div style="color:${s.color}">${s.label}: ${formatMoney(row[s.key])}</div>`).join('');
      tooltip.style.display = 'block';

      const px = (cx / W) * rect.width;
      const tipW = tooltip.offsetWidth || 160;
      const left = px + tipW + 16 > rect.width ? Math.max(4, px - tipW - 12) : px + 12;
      tooltip.style.left = `${left}px`;
      tooltip.style.top = '8px';
    };

    const hideTooltip = () => {
      hoverLine.setAttribute('visibility', 'hidden');
      hoverDots.forEach((d) => d.setAttribute('visibility', 'hidden'));
      tooltip.style.display = 'none';
    };

    overlay.addEventListener('mousemove', (e) => showAt(e.clientX));
    overlay.addEventListener('touchmove', (e) => {
      if (e.touches[0]) showAt(e.touches[0].clientX);
    }, { passive: true });
    overlay.addEventListener('mouseleave', hideTooltip);
    overlay.addEventListener('touchend', hideTooltip);
  }

  function renderTable(tbodyId, rows, columns) {
    const tbody = document.getElementById(tbodyId);
    if (!tbody) return;
    tbody.innerHTML = rows.map((row) =>
      `<tr>${columns.map((col) => `<td>${col.format ? col.format(row[col.key], row) : row[col.key]}</td>`).join('')}</tr>`
    ).join('');
  }

  function setupCsvExport(btnId, getRows, columns, filename) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.addEventListener('click', () => {
      const rows = getRows();
      const header = columns.map((c) => `"${c.label}"`).join(',');
      const lines = rows.map((r) => columns.map((c) => {
        const val = c.raw ? c.raw(r[c.key], r) : r[c.key];
        return typeof val === 'number' ? val.toFixed(2) : `"${val}"`;
      }).join(','));
      const csv = [header, ...lines].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    });
  }

  /* ==================== CALCULATORS ==================== */

  function initCompound() {
    const ids = ['ic-initial', 'ic-monthly', 'ic-rate', 'ic-freq', 'ic-years', 'ic-inflation'];
    applyQueryParams(ids);
    let lastRows = [];

    const tableCols = [
      { key: 'year', label: T.year },
      { key: 'contributed', label: T.contributed, format: formatMoney },
      { key: 'annualInterest', label: T.annualInterest, format: formatMoney },
      { key: 'interest', label: T.interest, format: formatMoney },
      { key: 'balance', label: T.totalBalance, format: formatMoney }
    ];

    const calculate = () => {
      const initial = readFloat('ic-initial', 0, 1e12, 0);
      const monthly = readFloat('ic-monthly', 0, 1e12, 0);
      const rate = readFloat('ic-rate', 0, 500, 0) / 100;
      const freq = readInt('ic-freq', 1, 365, 12);
      const years = readInt('ic-years', 1, 80, 1);
      const infRate = readFloat('ic-inflation', 0, 500, 0) / 100;

      const rows = [];
      let balance = initial;
      let prevInterest = 0;

      for (let y = 1; y <= years; y++) {
        if (freq === 12) {
          const mRate = rate / 12;
          for (let m = 0; m < 12; m++) {
            balance = balance * (1 + mRate) + monthly;
          }
        } else if (freq === 4) {
          const qRate = rate / 4;
          for (let q = 0; q < 4; q++) {
            balance = balance * (1 + qRate) + monthly * 3;
          }
        } else {
          balance = balance * (1 + rate) + monthly * 12;
        }

        const contributed = initial + monthly * 12 * y;
        const interest = Math.max(0, balance - contributed);
        const annualInterest = Math.max(0, interest - prevInterest);
        prevInterest = interest;
        const realBalance = balance / Math.pow(1 + infRate, y);

        rows.push({ year: y, contributed, interest, annualInterest, balance, realBalance });
      }

      lastRows = rows;
      const finalRow = rows[rows.length - 1];
      document.getElementById('ic-final').textContent = formatMoney(finalRow.balance);
      document.getElementById('ic-contrib').textContent = formatMoney(finalRow.contributed);
      document.getElementById('ic-gain').textContent = formatMoney(finalRow.interest);

      const realEl = document.getElementById('ic-real-wrap');
      const realValEl = document.getElementById('ic-real');
      if (realEl && realValEl) {
        if (infRate > 0) {
          realEl.hidden = false;
          realValEl.textContent = formatMoney(finalRow.realBalance);
        } else {
          realEl.hidden = true;
        }
      }

      const capPct = finalRow.balance > 0 ? clamp((finalRow.contributed / finalRow.balance) * 100, 0, 100) : 50;
      document.getElementById('ic-bar-cap').style.width = capPct + '%';
      document.getElementById('ic-bar-int').style.width = (100 - capPct) + '%';

      const series = [
        { key: 'balance', label: T.totalBalance, color: '#10b981', fill: 'rgba(16, 185, 129, 0.16)' },
        { key: 'contributed', label: T.contributed, color: '#60a5fa', fill: 'rgba(96, 165, 250, 0.14)' }
      ];
      if (infRate > 0) {
        series.push({ key: 'realBalance', label: T.realBalance, color: '#fbbf24', fill: null });
      }

      renderChart('ic-chart', rows, series);
      renderTable('ic-tbody', rows, tableCols);
    };

    bindAutoCalc(ids, calculate);
    setupCurrencySelector(calculate);
    setupShareButton(ids);
    setupCsvExport('ic-csv', () => lastRows, tableCols, 'interes-compuesto.csv');
    document.getElementById('ic-calc-btn')?.addEventListener('click', calculate);
    calculate();
  }

  function initSavings() {
    const ids = ['sav-goal', 'sav-initial', 'sav-years', 'sav-rate'];
    applyQueryParams(ids);
    let lastRows = [];

    const tableCols = [
      { key: 'year', label: T.year },
      { key: 'contributed', label: T.contributed, format: formatMoney },
      { key: 'interest', label: T.interest, format: formatMoney },
      { key: 'balance', label: T.totalBalance, format: formatMoney }
    ];

    const calculate = () => {
      const goal = readFloat('sav-goal', 0, 1e12, 0);
      const initial = readFloat('sav-initial', 0, 1e12, 0);
      const years = readInt('sav-years', 1, 80, 1);
      const rate = readFloat('sav-rate', 0, 200, 0) / 100;

      const months = years * 12;
      const mRate = rate / 12;
      const futureInitial = initial * Math.pow(1 + mRate, months);
      const alreadyMet = futureInitial >= goal && goal > 0;

      let monthlyNeeded = 0;
      if (!alreadyMet) {
        const remaining = Math.max(0, goal - futureInitial);
        monthlyNeeded = mRate > 0
          ? remaining / ((Math.pow(1 + mRate, months) - 1) / mRate)
          : remaining / months;
      }

      const rows = [];
      let balance = initial;
      for (let y = 1; y <= years; y++) {
        for (let m = 0; m < 12; m++) {
          balance = balance * (1 + mRate) + monthlyNeeded;
        }
        const contributed = initial + monthlyNeeded * 12 * y;
        const interest = Math.max(0, balance - contributed);
        rows.push({ year: y, contributed, interest, balance });
      }
      lastRows = rows;

      const finalRow = rows[rows.length - 1];
      const banner = document.getElementById('sav-banner');
      if (banner) {
        if (alreadyMet) {
          banner.hidden = false;
          banner.textContent = T.goalAlreadyMet(formatMoney(finalRow.balance));
        } else {
          banner.hidden = true;
        }
      }

      document.getElementById('sav-monthly').textContent = formatMoney(monthlyNeeded);
      document.getElementById('sav-weekly').textContent = formatMoney((monthlyNeeded * 12) / 52);
      document.getElementById('sav-interest').textContent = formatMoney(finalRow.interest);

      const capPct = finalRow.balance > 0 ? clamp((finalRow.contributed / finalRow.balance) * 100, 0, 100) : 50;
      const barCap = document.getElementById('sav-bar-cap');
      const barInt = document.getElementById('sav-bar-int');
      if (barCap && barInt) {
        barCap.style.width = capPct + '%';
        barInt.style.width = (100 - capPct) + '%';
      }

      renderChart('sav-chart', rows, [
        { key: 'balance', label: T.totalBalance, color: '#10b981', fill: 'rgba(16, 185, 129, 0.16)' },
        { key: 'contributed', label: T.contributed, color: '#60a5fa', fill: 'rgba(96, 165, 250, 0.14)' }
      ]);
      renderTable('sav-tbody', rows, tableCols);
    };

    bindAutoCalc(ids, calculate);
    setupCurrencySelector(calculate);
    setupShareButton(ids);
    setupCsvExport('sav-csv', () => lastRows, tableCols, 'meta-ahorro.csv');
    document.getElementById('sav-calc-btn')?.addEventListener('click', calculate);
    calculate();
  }

  function initInflation() {
    const ids = ['inf-amount', 'inf-rate', 'inf-years'];
    applyQueryParams(ids);
    let lastRows = [];

    const tableCols = [
      { key: 'year', label: T.year },
      { key: 'realValue', label: T.purchasingPower, format: formatMoney },
      { key: 'futureCost', label: T.futureCost, format: formatMoney },
      { key: 'lossPct', label: T.lossPct, format: (v) => `${v.toFixed(1)}%` }
    ];

    const calculate = () => {
      const amount = readFloat('inf-amount', 0, 1e12, 0);
      const rate = readFloat('inf-rate', 0, 500, 0) / 100;
      const years = readInt('inf-years', 1, 80, 1);

      const rows = [];
      for (let y = 1; y <= years; y++) {
        const factor = Math.pow(1 + rate, y);
        const futureCost = amount * factor;
        const realValue = factor > 0 ? amount / factor : 0;
        const lossPct = amount > 0 ? ((amount - realValue) / amount) * 100 : 0;
        rows.push({ year: y, realValue, futureCost, lossPct });
      }
      lastRows = rows;

      const last = rows[rows.length - 1];
      document.getElementById('inf-real').textContent = formatMoney(last.realValue);
      document.getElementById('inf-future').textContent = formatMoney(last.futureCost);
      document.getElementById('inf-loss').textContent = last.lossPct.toFixed(1) + '%';

      const keepPct = clamp(100 - last.lossPct, 0, 100);
      document.getElementById('inf-bar-keep').style.width = keepPct + '%';
      document.getElementById('inf-bar-lost').style.width = (100 - keepPct) + '%';

      renderChart('inf-chart', rows, [
        { key: 'futureCost', label: T.futureCost, color: '#fbbf24', fill: 'rgba(251, 191, 36, 0.12)' },
        { key: 'realValue', label: T.purchasingPower, color: '#f87171', fill: 'rgba(248, 113, 113, 0.14)' }
      ]);
      renderTable('inf-tbody', rows, tableCols);
    };

    bindAutoCalc(ids, calculate);
    setupCurrencySelector(calculate);
    setupShareButton(ids);
    setupCsvExport('inf-csv', () => lastRows, tableCols, 'inflacion.csv');
    document.getElementById('inf-calc-btn')?.addEventListener('click', calculate);
    calculate();
  }

  function initRates() {
    const ids = ['rate-type', 'rate-val', 'rate-freq'];
    applyQueryParams(ids);

    const calculate = () => {
      const type = document.getElementById('rate-type').value;
      const val = readFloat('rate-val', 0, 1000, 0) / 100;
      const n = readInt('rate-freq', 1, 365, 12);

      let resultRate = 0;
      let periodicRate = 0;
      let tea = 0;

      if (type === 'tna_to_tea') {
        periodicRate = val / n;
        tea = Math.pow(1 + periodicRate, n) - 1;
        resultRate = tea;
        document.getElementById('rate-result-label').textContent =
          LANG === 'en' ? 'Annual Percentage Yield (APY)' : 'Tasa Efectiva Anual (TEA)';
      } else {
        tea = val;
        periodicRate = Math.pow(1 + tea, 1 / n) - 1;
        resultRate = periodicRate * n;
        document.getElementById('rate-result-label').textContent =
          LANG === 'en' ? 'Annual Percentage Rate (APR)' : 'Tasa Nominal Anual (TNA)';
      }

      const effMonthly = Math.pow(1 + tea, 1 / 12) - 1;
      document.getElementById('rate-result').textContent = (resultRate * 100).toFixed(2) + '%';
      document.getElementById('rate-periodic').textContent = (periodicRate * 100).toFixed(2) + '%';
      document.getElementById('rate-monthly').textContent = (effMonthly * 100).toFixed(2) + '%';

      const freqs = [365, 12, 4, 2, 1];
      const tbody = document.getElementById('rate-tbody');
      if (tbody) {
        tbody.innerHTML = freqs.map((fn) => {
          let eqRate, pRate;
          if (type === 'tna_to_tea') {
            pRate = val / fn;
            eqRate = Math.pow(1 + pRate, fn) - 1;
          } else {
            pRate = Math.pow(1 + val, 1 / fn) - 1;
            eqRate = pRate * fn;
          }
          const highlight = fn === n ? ' class="text-accent"' : '';
          return `<tr${highlight}>
            <td>${T.freqNames[fn]}</td>
            <td>${(pRate * 100).toFixed(3)}%</td>
            <td><strong>${(eqRate * 100).toFixed(2)}%</strong></td>
          </tr>`;
        }).join('');
      }
    };

    bindAutoCalc(ids, calculate);
    setupCurrencySelector(calculate);
    setupShareButton(ids);
    document.getElementById('rate-calc-btn')?.addEventListener('click', calculate);
    calculate();
  }

  function initContact() {
    const form = document.getElementById('contact-form');
    const status = document.getElementById('c-status');
    const copyBtn = document.getElementById('copy-email-btn');

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = (document.getElementById('c-name')?.value || '').trim();
        const email = (document.getElementById('c-email')?.value || '').trim();
        const msg = (document.getElementById('c-msg')?.value || '').trim();
        const subject = encodeURIComponent(`[FinanzasCalc] Consulta de ${name}`);
        const body = encodeURIComponent(`Nombre: ${name}\nCorreo: ${email}\n\nMensaje:\n${msg}`);
        if (status) {
          status.textContent = T.mailNotice;
          status.hidden = false;
        }
        window.location.href = `mailto:fraanbusiness1@gmail.com?subject=${subject}&body=${body}`;
      });
    }

    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText('fraanbusiness1@gmail.com').then(() => {
            copyBtn.textContent = T.emailCopied;
            setTimeout(() => { copyBtn.textContent = T.copyEmail; }, 2000);
          });
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.calc;
    if (page === 'compound') initCompound();
    else if (page === 'savings') initSavings();
    else if (page === 'inflation') initInflation();
    else if (page === 'rates') initRates();
    else if (page === 'contact') initContact();
  });
})();
