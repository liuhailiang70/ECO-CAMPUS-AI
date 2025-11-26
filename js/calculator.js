document.addEventListener('DOMContentLoaded', function() {
  const calculatorForm = document.getElementById('savings-calculator');

  // Initialise results display with zeros
  updateResults(0, 0, 0, 0);

  // Handle form submit
  calculatorForm.addEventListener('submit', function(e) {
    e.preventDefault();

    // Read input values
    const campusArea = parseFloat(document.getElementById('campus-area').value);
    const studentCount = parseFloat(document.getElementById('student-count').value);
    const electricityRate = parseFloat(document.getElementById('electricity-rate').value);
    const workingDays = parseFloat(document.getElementById('working-days').value);

    // Basic consumption model:
    // Hourly consumption (kWh) = (area * 0.12) + (students * 2.5)
    const hourlyConsumption = (campusArea * 0.12) + (studentCount * 2.5);

    // Daily consumption: assume 16 hours of operation
    const dailyConsumption = hourlyConsumption * 16;

    // Annual consumption (kWh)
    const annualConsumption = dailyConsumption * workingDays;

    // Current annual energy cost
    const currentCost = annualConsumption * electricityRate;

    // Potential savings: assume 20% reduction
    const annualSavings = currentCost * 0.2;

    // Five-year savings
    const fiveYearSavings = annualSavings * 5;

    // CO₂ reduction:
    // 1 kWh ≈ 0.5 kg CO₂ → convert to tons
    const carbonReduction = (annualConsumption * 0.2 * 0.5) / 1000;

    // Update numbers in the UI
    updateResults(currentCost, annualSavings, fiveYearSavings, carbonReduction);

    // Add a simple appearance animation for results
    animateResults();
  });

  // Update result text nodes
  function updateResults(currentCost, annualSavings, fiveYearSavings, carbonReduction) {
    document.getElementById('current-cost').textContent =
      formatCurrency(currentCost);
    document.getElementById('annual-savings').textContent =
      formatCurrency(annualSavings);
    document.getElementById('five-year-savings').textContent =
      formatCurrency(fiveYearSavings);
    document.getElementById('carbon-reduction').textContent =
      carbonReduction.toFixed(1) + ' tons';
  }

  // Format value as USD currency
  function formatCurrency(value) {
    return '$' + value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  // Simple fade / slide-in animation for result values
  function animateResults() {
    const resultNumbers = document.querySelectorAll('.result-number');
    resultNumbers.forEach(element => {
      element.style.opacity = '0';
      element.style.transform = 'translateY(20px)';

      setTimeout(() => {
        element.style.transition = 'all 0.5s ease';
        element.style.opacity = '1';
        element.style.transform = 'translateY(0)';
      }, 100);
    });
  }
});
