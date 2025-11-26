// js/dashboard.js
document.addEventListener('DOMContentLoaded', () => {
  const buildingSelect = document.getElementById('building-select');
  const rangeButtons = document.querySelectorAll('[data-range]');
  const alertsBody = document.getElementById('alerts-body');
  const alertsUpdated = document.getElementById('alerts-updated');

  // KPI elements
  const kpiLoad = document.getElementById('kpi-load');
  const kpiLoadChange = document.getElementById('kpi-load-change');
  const kpiConsumption = document.getElementById('kpi-consumption');
  const kpiSavings = document.getElementById('kpi-savings');
  const kpiSavingsPercent = document.getElementById('kpi-savings-percent');
  const kpiAlerts = document.getElementById('kpi-alerts');
  const kpiAlertsDetail = document.getElementById('kpi-alerts-detail');

  // Keep last load for "vs last hour"
  let lastAverageLoad = null;

  // Chart instances
  let loadChart;
  let breakdownChart;

  // Tariff assumption for demo
  const TARIFF_PER_KWH = 0.25;

  // ========= CHART INITIALISATION =========
  function initCharts() {
    const loadCtx = document.getElementById('loadChart').getContext('2d');
    const breakdownCtx = document.getElementById('breakdownChart').getContext('2d');

    loadChart = new Chart(loadCtx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'AI baseline',
            data: [],
            borderColor: 'rgba(108, 117, 125, 1)', // gray
            borderWidth: 2,
            borderDash: [6, 4],
            pointRadius: 0,
            tension: 0.3
          },
          {
            label: 'Actual load',
            data: [],
            borderColor: 'rgba(25, 135, 84, 1)', // bootstrap success
            backgroundColor: 'rgba(25, 135, 84, 0.1)',
            borderWidth: 2,
            pointRadius: 0,
            fill: true,
            tension: 0.3
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            labels: {
              boxWidth: 12
            }
          }
        },
        interaction: {
          mode: 'index',
          intersect: false
        },
        scales: {
          x: {
            ticks: {
              maxTicksLimit: 6
            },
            grid: {
              display: false
            }
          },
          y: {
            title: {
              display: true,
              text: 'kW'
            },
            grid: {
              color: 'rgba(0,0,0,0.05)'
            }
          }
        }
      }
    });

    breakdownChart = new Chart(breakdownCtx, {
      type: 'doughnut',
      data: {
        labels: ['HVAC', 'Lighting', 'Plug loads', 'EV charging'],
        datasets: [
          {
            data: [40, 30, 20, 10],
            backgroundColor: [
              'rgba(25, 135, 84, 0.9)',   // HVAC
              'rgba(25, 135, 84, 0.6)',   // Lighting
              'rgba(25, 135, 84, 0.3)',   // Plug loads
              'rgba(25, 135, 84, 0.15)'   // EV
            ],
            borderWidth: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            callbacks: {
              label: ctx => {
                const label = ctx.label || '';
                const value = ctx.raw || 0;
                return `${label}: ${value.toFixed(0)}%`;
              }
            }
          }
        },
        cutout: '65%'
      }
    });
  }

  // ========= DATA GENERATION =========
  function generateTimeLabels(range) {
    const labels = [];
    if (range === 'hour') {
      // 12 points for the last hour (5-min resolution)
      for (let i = 0; i < 12; i++) {
        labels.push(`${i * 5} min`);
      }
    } else if (range === 'day') {
      // 24 hours
      for (let i = 0; i < 24; i++) {
        labels.push(`${i}:00`);
      }
    } else {
      // week: 7 days
      const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      for (let i = 0; i < 7; i++) {
        labels.push(days[i]);
      }
    }
    return labels;
  }

  // Baseline shape depends slightly on building
  function baseLoadForBuilding(building) {
    switch (building) {
      case 'library': return 220;
      case 'engineering': return 260;
      case 'dorm': return 180;
      case 'labs': return 300;
      default: return 240; // campus
    }
  }

  function generateBaseline(building, range, length) {
    const base = baseLoadForBuilding(building);
    const values = [];
    for (let i = 0; i < length; i++) {
      let factor = 1;

      if (range === 'hour') {
        // Small internal variation
        factor += (Math.sin(i / 3) * 0.1);
      } else if (range === 'day') {
        // Simulate daily curve: low at night, high in the middle of the day
        const x = (i / 24) * Math.PI * 2;
        factor += Math.sin(x) * 0.4;
      } else {
        // Week: a bit higher mid-week
        const mid = (length - 1) / 2;
        const dist = Math.abs(i - mid);
        factor += (0.3 - (dist / length) * 0.3);
      }

      const noise = (Math.random() - 0.5) * 20; // ±10 kW
      values.push(Math.max(40, base * factor + noise));
    }
    return values;
  }

  function generateActualFromBaseline(baseline) {
    // Actual is 10–25% below baseline, plus some noise
    return baseline.map(v => {
      const reduction = 0.10 + Math.random() * 0.15;
      const noise = (Math.random() - 0.5) * 10; // ±5 kW
      return Math.max(20, v * (1 - reduction) + noise);
    });
  }

  function randomBreakdown(building) {
    // Different mix for different buildings
    let hvac = 40;
    let lighting = 30;
    let plugs = 20;
    let ev = 10;

    if (building === 'dorm') {
      hvac = 35; lighting = 25; plugs = 30; ev = 10;
    } else if (building === 'labs') {
      hvac = 30; lighting = 20; plugs = 40; ev = 10;
    } else if (building === 'library') {
      hvac = 35; lighting = 35; plugs = 20; ev = 10;
    }

    // Add small random wiggle but keep sum ~100
    const tweak = () => (Math.random() - 0.5) * 4;
    hvac += tweak();
    lighting += tweak();
    plugs += tweak();
    ev = 100 - hvac - lighting - plugs;

    return [hvac, lighting, plugs, ev];
  }

  function generateAlerts(building) {
    const now = new Date();
    const fmtTime = minutesAgo => {
      const d = new Date(now.getTime() - minutesAgo * 60 * 1000);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const baseAlerts = [
      {
        time: fmtTime(5),
        location: 'Dormitory B',
        type: 'High-risk appliance',
        details: 'Heater detected above policy threshold.',
        level: 'critical'
      },
      {
        time: fmtTime(18),
        location: 'Library – Level 2',
        type: 'Lighting dimmed',
        details: 'Daylight sufficient, lights reduced to 40%.',
        level: 'info'
      },
      {
        time: fmtTime(32),
        location: 'Engineering Building',
        type: 'HVAC anomaly',
        details: 'Unexpected load spike in AHU-03.',
        level: 'warning'
      },
      {
        time: fmtTime(55),
        location: 'Science Labs – Cold room',
        type: 'Continuous load',
        details: 'Compressor running 30% longer than baseline.',
        level: 'warning'
      }
    ];

    // Light filter to "bias" by building
    if (building === 'dorm') {
      return baseAlerts.filter(a => a.location.includes('Dormitory') || a.level !== 'info');
    }
    if (building === 'library') {
      return baseAlerts.filter(a => a.location.includes('Library') || a.level !== 'critical');
    }
    if (building === 'labs') {
      return baseAlerts.filter(a => a.location.includes('Lab') || a.location.includes('Science'));
    }
    return baseAlerts;
  }

  // ========= KPI & TABLE UPDATES =========
  function updateKPIs(baseline, actual, alerts) {
    if (!baseline.length || !actual.length) return;

    const lastBaseline = baseline[baseline.length - 1];
    const lastActual = actual[actual.length - 1];

    const avgActual = actual.reduce((a, b) => a + b, 0) / actual.length;
    const avgBaseline = baseline.reduce((a, b) => a + b, 0) / baseline.length;

    // Current load (kW)
    kpiLoad.textContent = `${lastActual.toFixed(1)} kW`;

    if (lastAverageLoad === null) {
      kpiLoadChange.textContent = 'vs. last period: –';
    } else {
      const diff = avgActual - lastAverageLoad;
      const sign = diff >= 0 ? '+' : '–';
      const arrow = diff >= 0 ? '↑' : '↓';
      kpiLoadChange.textContent =
        `vs. last period: ${arrow} ${sign}${Math.abs(diff).toFixed(1)} kW`;
    }
    lastAverageLoad = avgActual;

    // Today’s consumption (kWh) – rough estimate based on average kW
    // Assume 16 hours of operation for a "day" view
    const estimatedDailyKWh = avgActual * 16;
    kpiConsumption.textContent = `${estimatedDailyKWh.toFixed(0)} kWh`;

    // Real-time savings vs baseline
    const savingsKW = Math.max(0, lastBaseline - lastActual);
    const savingsPerHour = savingsKW * TARIFF_PER_KWH;
    const savingsPercent =
      avgBaseline > 0 ? ((avgBaseline - avgActual) / avgBaseline) * 100 : 0;

    kpiSavings.textContent = `$${savingsPerHour.toFixed(2)} /h`;
    kpiSavingsPercent.textContent = `${savingsPercent.toFixed(1)}% below AI baseline`;

    // Alerts
    kpiAlerts.textContent = alerts.length.toString();
    if (alerts.length === 0) {
      kpiAlertsDetail.textContent = 'No current issues';
    } else {
      const criticalCount = alerts.filter(a => a.level === 'critical').length;
      const warningCount = alerts.filter(a => a.level === 'warning').length;
      const infoCount = alerts.filter(a => a.level === 'info').length;
      const parts = [];
      if (criticalCount) parts.push(`${criticalCount} critical`);
      if (warningCount) parts.push(`${warningCount} warning`);
      if (infoCount) parts.push(`${infoCount} info`);
      kpiAlertsDetail.textContent = parts.join(', ');
    }
  }

  function updateAlertsTable(alerts) {
    alertsBody.innerHTML = '';
    alerts.forEach(alert => {
      const tr = document.createElement('tr');

      const badgeClass =
        alert.level === 'critical'
          ? 'bg-danger'
          : alert.level === 'warning'
          ? 'bg-warning text-dark'
          : 'bg-success';

      tr.innerHTML = `
        <td>${alert.time}</td>
        <td>${alert.location}</td>
        <td>${alert.type}</td>
        <td>${alert.details}</td>
        <td class="text-end">
          <span class="badge ${badgeClass} text-white text-capitalize">
            ${alert.level}
          </span>
        </td>
      `;
      alertsBody.appendChild(tr);
    });

    const now = new Date();
    alertsUpdated.textContent = now.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  // ========= MAIN UPDATE FUNCTION =========
  function updateDashboard() {
    const building = buildingSelect.value;
    const activeRangeBtn = document.querySelector('[data-range].active');
    const range = activeRangeBtn ? activeRangeBtn.dataset.range : 'hour';

    const labels = generateTimeLabels(range);
    const baseline = generateBaseline(building, range, labels.length);
    const actual = generateActualFromBaseline(baseline);
    const breakdown = randomBreakdown(building);
    const alerts = generateAlerts(building);

    // Update line chart
    loadChart.data.labels = labels;
    loadChart.data.datasets[0].data = baseline;
    loadChart.data.datasets[1].data = actual;
    loadChart.update();

    // Update breakdown
    breakdownChart.data.datasets[0].data = breakdown;
    breakdownChart.update();

    // Update KPIs and alerts table
    updateKPIs(baseline, actual, alerts);
    updateAlertsTable(alerts);
  }

  // ========= EVENT BINDINGS =========
  rangeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      rangeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      updateDashboard();
    });
  });

  buildingSelect.addEventListener('change', () => {
    updateDashboard();
  });

  // ========= INITIALISE =========
  initCharts();
  updateDashboard();

  // Optional "live" feel: refresh every 10s with new random data
  setInterval(updateDashboard, 10000);
});
