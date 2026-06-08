// SIP Calculator Controller

// Calculate SIP returns
exports.calculateSIP = (req, res) => {
  try {
    const { monthlyInvestment, expectedReturnRate, timePeriod, inflationRate = 0 } = req.body;

    // Validate inputs
    if (!monthlyInvestment || !expectedReturnRate || !timePeriod) {
      return res.status(400).json({
        error: 'Missing required fields: monthlyInvestment, expectedReturnRate, timePeriod'
      });
    }

    if (monthlyInvestment <= 0 || expectedReturnRate <= 0 || timePeriod <= 0) {
      return res.status(400).json({
        error: 'All values must be positive numbers'
      });
    }

    // Convert annual rate to monthly rate
    const monthlyRate = expectedReturnRate / 12 / 100;
    const months = timePeriod * 12;

    // Calculate future value using SIP formula
    // FV = P × [((1 + r)^n - 1) / r] × (1 + r)
    let futureValue;
    if (monthlyRate === 0) {
      futureValue = monthlyInvestment * months;
    } else {
      futureValue = monthlyInvestment * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate);
    }

    const totalInvestment = monthlyInvestment * months;
    const totalReturns = futureValue - totalInvestment;

    // Calculate inflation-adjusted returns if inflation rate is provided
    let inflationAdjustedValue = futureValue;
    let realReturns = totalReturns;
    if (inflationRate > 0) {
      const inflationFactor = Math.pow(1 + inflationRate / 100, timePeriod);
      inflationAdjustedValue = futureValue / inflationFactor;
      realReturns = inflationAdjustedValue - totalInvestment;
    }

    // Generate yearly breakdown for visualization
    const yearlyBreakdown = generateYearlyBreakdown(
      monthlyInvestment,
      expectedReturnRate,
      timePeriod
    );

    // Calculate wealth gain percentage
    const wealthGainPercentage = totalInvestment > 0 ? (totalReturns / totalInvestment) * 100 : 0;

    res.json({
      summary: {
        monthlyInvestment,
        expectedReturnRate,
        timePeriod,
        inflationRate,
        totalInvestment,
        futureValue,
        totalReturns,
        wealthGainPercentage,
        inflationAdjustedValue,
        realReturns
      },
      yearlyBreakdown,
      calculations: {
        monthlyRate,
        totalMonths: months,
        formula: 'FV = P × [((1 + r)^n - 1) / r] × (1 + r)'
      }
    });
  } catch (error) {
    console.error('Error calculating SIP:', error);
    res.status(500).json({ error: 'Failed to calculate SIP returns' });
  }
};

// Generate yearly breakdown for SIP
function generateYearlyBreakdown(monthlyInvestment, annualRate, years) {
  const breakdown = [];
  const monthlyRate = annualRate / 12 / 100;
  
  for (let year = 1; year <= years; year++) {
    const months = year * 12;
    let futureValue;
    
    if (monthlyRate === 0) {
      futureValue = monthlyInvestment * months;
    } else {
      futureValue = monthlyInvestment * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate);
    }
    
    const totalInvestment = monthlyInvestment * months;
    const returns = futureValue - totalInvestment;
    
    breakdown.push({
      year,
      totalInvestment: Math.round(totalInvestment),
      futureValue: Math.round(futureValue),
      returns: Math.round(returns),
      wealthGain: totalInvestment > 0 ? Math.round((returns / totalInvestment) * 100) : 0
    });
  }
  
  return breakdown;
}

// Calculate lumpsum investment returns
exports.calculateLumpsum = (req, res) => {
  try {
    const { lumpsumAmount, expectedReturnRate, timePeriod, inflationRate = 0 } = req.body;

    // Validate inputs
    if (!lumpsumAmount || !expectedReturnRate || !timePeriod) {
      return res.status(400).json({
        error: 'Missing required fields: lumpsumAmount, expectedReturnRate, timePeriod'
      });
    }

    if (lumpsumAmount <= 0 || expectedReturnRate <= 0 || timePeriod <= 0) {
      return res.status(400).json({
        error: 'All values must be positive numbers'
      });
    }

    // Calculate future value using compound interest formula
    // FV = PV × (1 + r)^n
    const futureValue = lumpsumAmount * Math.pow(1 + expectedReturnRate / 100, timePeriod);
    const totalReturns = futureValue - lumpsumAmount;

    // Calculate inflation-adjusted returns if inflation rate is provided
    let inflationAdjustedValue = futureValue;
    let realReturns = totalReturns;
    if (inflationRate > 0) {
      const inflationFactor = Math.pow(1 + inflationRate / 100, timePeriod);
      inflationAdjustedValue = futureValue / inflationFactor;
      realReturns = inflationAdjustedValue - lumpsumAmount;
    }

    // Generate yearly breakdown
    const yearlyBreakdown = [];
    for (let year = 1; year <= timePeriod; year++) {
      const yearValue = lumpsumAmount * Math.pow(1 + expectedReturnRate / 100, year);
      const yearReturns = yearValue - lumpsumAmount;
      
      yearlyBreakdown.push({
        year,
        investedAmount: lumpsumAmount,
        futureValue: Math.round(yearValue),
        returns: Math.round(yearReturns),
        wealthGain: Math.round((yearReturns / lumpsumAmount) * 100)
      });
    }

    // Calculate wealth gain percentage
    const wealthGainPercentage = (totalReturns / lumpsumAmount) * 100;

    res.json({
      summary: {
        lumpsumAmount,
        expectedReturnRate,
        timePeriod,
        inflationRate,
        futureValue,
        totalReturns,
        wealthGainPercentage,
        inflationAdjustedValue,
        realReturns
      },
      yearlyBreakdown,
      calculations: {
        formula: 'FV = PV × (1 + r)^n'
      }
    });
  } catch (error) {
    console.error('Error calculating lumpsum:', error);
    res.status(500).json({ error: 'Failed to calculate lumpsum returns' });
  }
};

// Calculate required investment for target amount
exports.calculateTargetAmount = (req, res) => {
  try {
    const { targetAmount, expectedReturnRate, timePeriod, investmentType = 'SIP' } = req.body;

    // Validate inputs
    if (!targetAmount || !expectedReturnRate || !timePeriod) {
      return res.status(400).json({
        error: 'Missing required fields: targetAmount, expectedReturnRate, timePeriod'
      });
    }

    if (targetAmount <= 0 || expectedReturnRate <= 0 || timePeriod <= 0) {
      return res.status(400).json({
        error: 'All values must be positive numbers'
      });
    }

    let requiredInvestment;

    if (investmentType === 'SIP') {
      // Calculate required monthly SIP for target amount
      // Rearranging SIP formula: P = FV / [((1 + r)^n - 1) / r] × (1 + r)
      const monthlyRate = expectedReturnRate / 12 / 100;
      const months = timePeriod * 12;
      
      if (monthlyRate === 0) {
        requiredInvestment = targetAmount / months;
      } else {
        requiredInvestment = targetAmount / (((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate));
      }
    } else {
      // Calculate required lumpsum amount for target
      // Rearranging compound interest formula: PV = FV / (1 + r)^n
      requiredInvestment = targetAmount / Math.pow(1 + expectedReturnRate / 100, timePeriod);
    }

    const totalInvestment = investmentType === 'SIP' ? requiredInvestment * timePeriod * 12 : requiredInvestment;
    const totalReturns = targetAmount - totalInvestment;

    res.json({
      targetAmount,
      expectedReturnRate,
      timePeriod,
      investmentType,
      requiredInvestment: Math.round(requiredInvestment),
      totalInvestment: Math.round(totalInvestment),
      totalReturns: Math.round(totalReturns),
      investmentFrequency: investmentType === 'SIP' ? 'Monthly' : 'One-time'
    });
  } catch (error) {
    console.error('Error calculating target amount:', error);
    res.status(500).json({ error: 'Failed to calculate required investment' });
  }
};

// Compare different investment scenarios
exports.compareInvestments = (req, res) => {
  try {
    const { scenarios } = req.body;

    if (!scenarios || !Array.isArray(scenarios) || scenarios.length === 0) {
      return res.status(400).json({
        error: 'Please provide at least one investment scenario'
      });
    }

    const comparisons = scenarios.map((scenario, index) => {
      const { monthlyInvestment, expectedReturnRate, timePeriod, name } = scenario;
      
      if (!monthlyInvestment || !expectedReturnRate || !timePeriod) {
        throw new Error(`Scenario ${index + 1} has missing required fields`);
      }

      const monthlyRate = expectedReturnRate / 12 / 100;
      const months = timePeriod * 12;

      let futureValue;
      if (monthlyRate === 0) {
        futureValue = monthlyInvestment * months;
      } else {
        futureValue = monthlyInvestment * ((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate);
      }

      const totalInvestment = monthlyInvestment * months;
      const totalReturns = futureValue - totalInvestment;

      return {
        name: name || `Scenario ${index + 1}`,
        monthlyInvestment,
        expectedReturnRate,
        timePeriod,
        totalInvestment: Math.round(totalInvestment),
        futureValue: Math.round(futureValue),
        totalReturns: Math.round(totalReturns),
        wealthGainPercentage: Math.round((totalReturns / totalInvestment) * 100)
      };
    });

    // Sort by future value
    comparisons.sort((a, b) => b.futureValue - a.futureValue);

    res.json({
      comparisons,
      bestScenario: comparisons[0],
      worstScenario: comparisons[comparisons.length - 1]
    });
  } catch (error) {
    console.error('Error comparing investments:', error);
    res.status(500).json({ error: 'Failed to compare investments' });
  }
};
