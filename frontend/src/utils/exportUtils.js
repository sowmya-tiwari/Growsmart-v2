// Export utilities for comparison data

export const exportToCSV = (comparisonData) => {
  if (!comparisonData || !comparisonData.funds) {
    console.error('No comparison data to export');
    return;
  }

  const funds = comparisonData.funds;
  const headers = [
    'Fund Name',
    'Fund House',
    'Category',
    'Risk Level',
    'NAV',
    'AUM',
    '1Y Returns',
    '3Y Returns',
    '5Y Returns',
    'Expense Ratio',
    'Sharpe Ratio',
    'Sortino Ratio',
    'Alpha',
    'Beta',
    'Standard Deviation',
    'Max Drawdown'
  ];

  const csvContent = [
    headers.join(','),
    ...funds.map(fund => [
      `"${fund.name || 'N/A'}"`,
      `"${fund.fundHouse || fund.fund_manager || 'N/A'}"`,
      `"${fund.category || fund.fund_type || 'N/A'}"`,
      `"${fund.riskLevel || fund.risk_level || 'N/A'}"`,
      fund.nav || fund.current_nav || 'N/A',
      fund.aum || fund.assets_under_management || fund.total_assets || 'N/A',
      fund.returns?.['1y'] || fund.returns?.['1Y'] || fund.returns_1y || fund.return_1_year || 'N/A',
      fund.returns?.['3y'] || fund.returns?.['3Y'] || fund.returns_3y || fund.return_3_year || 'N/A',
      fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns_5y || fund.return_5_year || 'N/A',
      fund.expenseRatio || fund.expense || 'N/A',
      fund.sharpeRatio || fund.riskMetrics?.sharpeRatio || 'N/A',
      fund.sortinoRatio || fund.riskMetrics?.sortinoRatio || 'N/A',
      fund.alpha || fund.riskMetrics?.alpha || 'N/A',
      fund.beta || fund.riskMetrics?.beta || 'N/A',
      fund.standardDeviation || fund.riskMetrics?.standardDeviation || 'N/A',
      fund.maxDrawdown || fund.riskMetrics?.maxDrawdown || 'N/A'
    ].map(value => `"${value}"`).join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `fund-comparison-${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportToJSON = (comparisonData) => {
  if (!comparisonData || !comparisonData.funds) {
    console.error('No comparison data to export');
    return;
  }

  const exportData = {
    comparisonDate: comparisonData.comparisonDate,
    dataFreshness: comparisonData.dataFreshness,
    funds: comparisonData.funds.map(fund => ({
      name: fund.name,
      fundHouse: fund.fundHouse || fund.fund_manager,
      category: fund.category || fund.fund_type,
      riskLevel: fund.riskLevel || fund.risk_level,
      nav: fund.nav || fund.current_nav,
      aum: fund.aum || fund.assets_under_management || fund.total_assets,
      returns: fund.returns,
      riskMetrics: {
        sharpeRatio: fund.sharpeRatio || fund.riskMetrics?.sharpeRatio,
        sortinoRatio: fund.sortinoRatio || fund.riskMetrics?.sortinoRatio,
        alpha: fund.alpha || fund.riskMetrics?.alpha,
        beta: fund.beta || fund.riskMetrics?.beta,
        standardDeviation: fund.standardDeviation || fund.riskMetrics?.standardDeviation,
        maxDrawdown: fund.maxDrawdown || fund.riskMetrics?.maxDrawdown
      },
      expenseRatio: fund.expenseRatio || fund.expense,
      taxBenefit: fund.taxBenefit,
      fundType: fund.fundType,
      lastUpdated: fund.lastUpdated
    }))
  };

  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `fund-comparison-${new Date().toISOString().split('T')[0]}.json`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const generateComparisonSummary = (comparisonData) => {
  if (!comparisonData || !comparisonData.funds) {
    return 'No comparison data available';
  }

  const funds = comparisonData.funds;
  const summary = [];

  summary.push(`# Mutual Fund Comparison Summary`);
  summary.push(`**Date:** ${new Date(comparisonData.comparisonDate).toLocaleString()}`);
  summary.push(`**Number of Funds:** ${funds.length}`);
  summary.push(`**Data Freshness:** ${comparisonData.dataFreshness}`);
  summary.push('');

  // Best performers by different metrics
  const best1Y = funds.reduce((max, fund) => 
    (fund.returns?.['1y'] || fund.returns?.['1Y'] || 0) > (max.returns?.['1y'] || max.returns?.['1Y'] || 0) ? fund : max
  );

  const best3Y = funds.reduce((max, fund) => 
    (fund.returns?.['3y'] || fund.returns?.['3Y'] || 0) > (max.returns?.['3y'] || max.returns?.['3Y'] || 0) ? fund : max
  );

  const bestSharpe = funds.reduce((max, fund) => 
    (fund.sharpeRatio || fund.riskMetrics?.sharpeRatio || 0) > (max.sharpeRatio || max.riskMetrics?.sharpeRatio || 0) ? fund : max
  );

  const lowestRisk = funds.reduce((min, fund) => 
    (fund.standardDeviation || fund.riskMetrics?.standardDeviation || 100) < (min.standardDeviation || min.riskMetrics?.standardDeviation || 100) ? fund : min
  );

  summary.push(`## 🏆 Top Performers`);
  summary.push(`- **Best 1Y Returns:** ${best1Y.name || 'Unknown'} (${(best1Y.returns?.['1y'] || best1Y.returns?.['1Y'] || 0).toFixed(2)}%)`);
  summary.push(`- **Best 3Y Returns:** ${best3Y.name || 'Unknown'} (${(best3Y.returns?.['3y'] || best3Y.returns?.['3Y'] || 0).toFixed(2)}%)`);
  summary.push(`- **Best Sharpe Ratio:** ${bestSharpe.name || 'Unknown'} (${(bestSharpe.sharpeRatio || bestSharpe.riskMetrics?.sharpeRatio || 0).toFixed(2)})`);
  summary.push(`- **Lowest Risk:** ${lowestRisk.name || 'Unknown'} (${(lowestRisk.standardDeviation || lowestRisk.riskMetrics?.standardDeviation || 0).toFixed(2)}%)`);
  summary.push('');

  summary.push(`## 📊 Fund Details`);
  funds.forEach((fund, index) => {
    summary.push(`### ${index + 1}. ${fund.name || 'Unknown Fund'}`);
    summary.push(`- **Fund House:** ${fund.fundHouse || fund.fund_manager || 'N/A'}`);
    summary.push(`- **Category:** ${fund.category || fund.fund_type || 'N/A'}`);
    summary.push(`- **Risk Level:** ${fund.riskLevel || fund.risk_level || 'N/A'}`);
    summary.push(`- **NAV:** ₹${fund.nav || fund.current_nav || 'N/A'}`);
    summary.push(`- **AUM:** ₹${(fund.aum || fund.assets_under_management || fund.total_assets || 0).toLocaleString()} Cr`);
    summary.push(`- **1Y Returns:** ${(fund.returns?.['1y'] || fund.returns?.['1Y'] || 0).toFixed(2)}%`);
    summary.push(`- **3Y Returns:** ${(fund.returns?.['3y'] || fund.returns?.['3Y'] || 0).toFixed(2)}%`);
    summary.push(`- **5Y Returns:** ${(fund.returns?.['5y'] || fund.returns?.['5Y'] || 0).toFixed(2)}%`);
    summary.push(`- **Expense Ratio:** ${(fund.expenseRatio || fund.expense || 0).toFixed(2)}%`);
    summary.push(`- **Sharpe Ratio:** ${(fund.sharpeRatio || fund.riskMetrics?.sharpeRatio || 0).toFixed(2)}`);
    summary.push('');
  });

  summary.push(`---`);
  summary.push(`*Generated by GrowSmart Mutual Fund Comparison Tool*`);

  return summary.join('\n');
};

export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.error('Failed to copy text: ', err);
    return false;
  }
};
