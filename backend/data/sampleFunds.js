const sampleFunds = [
  {
    fundName: "HDFC Top 100 Fund",
    category: "Equity",
    fundHouse: "HDFC",
    benchmark: "Nifty 50 TRI",
    aum: 285432000000, // in rupees
    expenseRatio: 1.25,
    riskLevel: "High",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 859.32 },
      { date: new Date('2023-02-01'), nav: 872.45 },
      { date: new Date('2023-03-01'), nav: 889.12 },
      { date: new Date('2023-04-01'), nav: 876.34 },
      { date: new Date('2023-05-01'), nav: 892.67 },
      { date: new Date('2023-06-01'), nav: 915.43 },
      { date: new Date('2023-07-01'), nav: 928.91 },
      { date: new Date('2023-08-01'), nav: 941.22 },
      { date: new Date('2023-09-01'), nav: 933.58 },
      { date: new Date('2023-10-01'), nav: 956.77 },
      { date: new Date('2023-11-01'), nav: 969.84 },
      { date: new Date('2023-12-01'), nav: 982.15 }
    ],
    returns: {
      oneYear: 14.25,
      threeYear: 18.67,
      fiveYear: 16.89,
      sinceInception: 15.23
    },
    riskMetrics: {
      standardDeviation: 15.8,
      beta: 0.95,
      sharpeRatio: 0.89,
      alpha: 2.34
    }
  },
  {
    fundName: "ICICI Prudential Bluechip Fund",
    category: "Equity",
    fundHouse: "ICICI Prudential",
    benchmark: "Nifty 50 TRI",
    aum: 378921000000,
    expenseRatio: 1.18,
    riskLevel: "High",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 52.34 },
      { date: new Date('2023-02-01'), nav: 53.67 },
      { date: new Date('2023-03-01'), nav: 54.89 },
      { date: new Date('2023-04-01'), nav: 53.12 },
      { date: new Date('2023-05-01'), nav: 55.45 },
      { date: new Date('2023-06-01'), nav: 56.78 },
      { date: new Date('2023-07-01'), nav: 57.92 },
      { date: new Date('2023-08-01'), nav: 58.34 },
      { date: new Date('2023-09-01'), nav: 57.56 },
      { date: new Date('2023-10-01'), nav: 59.23 },
      { date: new Date('2023-11-01'), nav: 60.12 },
      { date: new Date('2023-12-01'), nav: 61.45 }
    ],
    returns: {
      oneYear: 17.45,
      threeYear: 19.23,
      fiveYear: 17.56,
      sinceInception: 16.78
    },
    riskMetrics: {
      standardDeviation: 16.2,
      beta: 1.02,
      sharpeRatio: 0.92,
      alpha: 3.12
    }
  },
  {
    fundName: "SBI Bluechip Fund",
    category: "Equity",
    fundHouse: "SBI",
    benchmark: "Nifty 50 TRI",
    aum: 412567000000,
    expenseRatio: 1.32,
    riskLevel: "High",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 178.45 },
      { date: new Date('2023-02-01'), nav: 181.23 },
      { date: new Date('2023-03-01'), nav: 184.67 },
      { date: new Date('2023-04-01'), nav: 179.89 },
      { date: new Date('2023-05-01'), nav: 186.34 },
      { date: new Date('2023-06-01'), nav: 189.56 },
      { date: new Date('2023-07-01'), nav: 192.78 },
      { date: new Date('2023-08-01'), nav: 194.23 },
      { date: new Date('2023-09-01'), nav: 191.67 },
      { date: new Date('2023-10-01'), nav: 196.89 },
      { date: new Date('2023-11-01'), nav: 199.34 },
      { date: new Date('2023-12-01'), nav: 201.78 }
    ],
    returns: {
      oneYear: 13.02,
      threeYear: 16.89,
      fiveYear: 15.67,
      sinceInception: 14.89
    },
    riskMetrics: {
      standardDeviation: 14.9,
      beta: 0.89,
      sharpeRatio: 0.87,
      alpha: 1.89
    }
  },
  {
    fundName: "Axis Bluechip Fund",
    category: "Equity",
    fundHouse: "Axis",
    benchmark: "Nifty 50 TRI",
    aum: 298765000000,
    expenseRatio: 1.15,
    riskLevel: "High",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 42.78 },
      { date: new Date('2023-02-01'), nav: 43.89 },
      { date: new Date('2023-03-01'), nav: 45.12 },
      { date: new Date('2023-04-01'), nav: 44.23 },
      { date: new Date('2023-05-01'), nav: 46.34 },
      { date: new Date('2023-06-01'), nav: 47.56 },
      { date: new Date('2023-07-01'), nav: 48.67 },
      { date: new Date('2023-08-01'), nav: 49.23 },
      { date: new Date('2023-09-01'), nav: 48.45 },
      { date: new Date('2023-10-01'), nav: 50.12 },
      { date: new Date('2023-11-01'), nav: 51.34 },
      { date: new Date('2023-12-01'), nav: 52.56 }
    ],
    returns: {
      oneYear: 22.89,
      threeYear: 21.45,
      fiveYear: 19.23,
      sinceInception: 18.67
    },
    riskMetrics: {
      standardDeviation: 17.8,
      beta: 1.08,
      sharpeRatio: 0.95,
      alpha: 4.23
    }
  },
  {
    fundName: "Mirae Asset Large Cap Fund",
    category: "Equity",
    fundHouse: "Mirae Asset",
    benchmark: "Nifty 50 TRI",
    aum: 187654000000,
    expenseRatio: 1.08,
    riskLevel: "High",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 67.89 },
      { date: new Date('2023-02-01'), nav: 69.12 },
      { date: new Date('2023-03-01'), nav: 70.45 },
      { date: new Date('2023-04-01'), nav: 68.78 },
      { date: new Date('2023-05-01'), nav: 71.23 },
      { date: new Date('2023-06-01'), nav: 72.56 },
      { date: new Date('2023-07-01'), nav: 73.89 },
      { date: new Date('2023-08-01'), nav: 74.67 },
      { date: new Date('2023-09-01'), nav: 73.89 },
      { date: new Date('2023-10-01'), nav: 75.34 },
      { date: new Date('2023-11-01'), nav: 76.78 },
      { date: new Date('2023-12-01'), nav: 78.12 }
    ],
    returns: {
      oneYear: 15.23,
      threeYear: 17.89,
      fiveYear: 16.45,
      sinceInception: 15.78
    },
    riskMetrics: {
      standardDeviation: 15.3,
      beta: 0.97,
      sharpeRatio: 0.88,
      alpha: 2.67
    }
  },
  {
    fundName: "Kotak Equity Opportunities Fund",
    category: "Equity",
    fundHouse: "Kotak",
    benchmark: "Nifty 50 TRI",
    aum: 156789000000,
    expenseRatio: 1.35,
    riskLevel: "High",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 234.56 },
      { date: new Date('2023-02-01'), nav: 237.89 },
      { date: new Date('2023-03-01'), nav: 241.23 },
      { date: new Date('2023-04-01'), nav: 238.67 },
      { date: new Date('2023-05-01'), nav: 244.56 },
      { date: new Date('2023-06-01'), nav: 247.89 },
      { date: new Date('2023-07-01'), nav: 251.23 },
      { date: new Date('2023-08-01'), nav: 253.67 },
      { date: new Date('2023-09-01'), nav: 250.89 },
      { date: new Date('2023-10-01'), nav: 256.78 },
      { date: new Date('2023-11-01'), nav: 259.12 },
      { date: new Date('2023-12-01'), nav: 262.45 }
    ],
    returns: {
      oneYear: 11.89,
      threeYear: 15.67,
      fiveYear: 14.23,
      sinceInception: 13.89
    },
    riskMetrics: {
      standardDeviation: 14.5,
      beta: 0.92,
      sharpeRatio: 0.82,
      alpha: 1.45
    }
  },
  {
    fundName: "SBI Debt Hybrid Fund",
    category: "Hybrid",
    fundHouse: "SBI",
    benchmark: "CRISIL Hybrid 50+50",
    aum: 98765400000,
    expenseRatio: 1.85,
    riskLevel: "Medium",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 34.56 },
      { date: new Date('2023-02-01'), nav: 34.89 },
      { date: new Date('2023-03-01'), nav: 35.12 },
      { date: new Date('2023-04-01'), nav: 35.34 },
      { date: new Date('2023-05-01'), nav: 35.56 },
      { date: new Date('2023-06-01'), nav: 35.78 },
      { date: new Date('2023-07-01'), nav: 35.89 },
      { date: new Date('2023-08-01'), nav: 36.01 },
      { date: new Date('2023-09-01'), nav: 36.12 },
      { date: new Date('2023-10-01'), nav: 36.23 },
      { date: new Date('2023-11-01'), nav: 36.34 },
      { date: new Date('2023-12-01'), nav: 36.45 }
    ],
    returns: {
      oneYear: 5.45,
      threeYear: 7.89,
      fiveYear: 6.78,
      sinceInception: 6.23
    },
    riskMetrics: {
      standardDeviation: 8.9,
      beta: 0.67,
      sharpeRatio: 0.61,
      alpha: 0.89
    }
  },
  {
    fundName: "ICICI Prudential Balanced Advantage Fund",
    category: "Hybrid",
    fundHouse: "ICICI Prudential",
    benchmark: "Nifty 50 TRI",
    aum: 456789000000,
    expenseRatio: 1.78,
    riskLevel: "Medium",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 28.67 },
      { date: new Date('2023-02-01'), nav: 29.12 },
      { date: new Date('2023-03-01'), nav: 29.56 },
      { date: new Date('2023-04-01'), nav: 29.89 },
      { date: new Date('2023-05-01'), nav: 30.23 },
      { date: new Date('2023-06-01'), nav: 30.56 },
      { date: new Date('2023-07-01'), nav: 30.89 },
      { date: new Date('2023-08-01'), nav: 31.12 },
      { date: new Date('2023-09-01'), nav: 31.34 },
      { date: new Date('2023-10-01'), nav: 31.56 },
      { date: new Date('2023-11-01'), nav: 31.78 },
      { date: new Date('2023-12-01'), nav: 32.01 }
    ],
    returns: {
      oneYear: 11.67,
      threeYear: 12.45,
      fiveYear: 10.89,
      sinceInception: 10.23
    },
    riskMetrics: {
      standardDeviation: 10.2,
      beta: 0.78,
      sharpeRatio: 0.72,
      alpha: 1.67
    }
  },
  {
    fundName: "HDFC Hybrid Equity Fund",
    category: "Hybrid",
    fundHouse: "HDFC",
    benchmark: "CRISIL Hybrid 35+65",
    aum: 234567000000,
    expenseRatio: 1.92,
    riskLevel: "Medium",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 156.78 },
      { date: new Date('2023-02-01'), nav: 158.12 },
      { date: new Date('2023-03-01'), nav: 159.45 },
      { date: new Date('2023-04-01'), nav: 160.23 },
      { date: new Date('2023-05-01'), nav: 161.56 },
      { date: new Date('2023-06-01'), nav: 162.89 },
      { date: new Date('2023-07-01'), nav: 164.12 },
      { date: new Date('2023-08-01'), nav: 165.34 },
      { date: new Date('2023-09-01'), nav: 166.56 },
      { date: new Date('2023-10-01'), nav: 167.78 },
      { date: new Date('2023-11-01'), nav: 169.01 },
      { date: new Date('2023-12-01'), nav: 170.23 }
    ],
    returns: {
      oneYear: 8.56,
      threeYear: 9.67,
      fiveYear: 8.23,
      sinceInception: 7.89
    },
    riskMetrics: {
      standardDeviation: 9.5,
      beta: 0.71,
      sharpeRatio: 0.65,
      alpha: 1.12
    }
  },
  {
    fundName: "Axis Liquid Fund",
    category: "Liquid",
    fundHouse: "Axis",
    benchmark: "CRISIL Liquid Fund Index",
    aum: 56789000000,
    expenseRatio: 0.45,
    riskLevel: "Low",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 1000.12 },
      { date: new Date('2023-02-01'), nav: 1000.23 },
      { date: new Date('2023-03-01'), nav: 1000.34 },
      { date: new Date('2023-04-01'), nav: 1000.45 },
      { date: new Date('2023-05-01'), nav: 1000.56 },
      { date: new Date('2023-06-01'), nav: 1000.67 },
      { date: new Date('2023-07-01'), nav: 1000.78 },
      { date: new Date('2023-08-01'), nav: 1000.89 },
      { date: new Date('2023-09-01'), nav: 1001.01 },
      { date: new Date('2023-10-01'), nav: 1001.12 },
      { date: new Date('2023-11-01'), nav: 1001.23 },
      { date: new Date('2023-12-01'), nav: 1001.34 }
    ],
    returns: {
      oneYear: 3.45,
      threeYear: 4.12,
      fiveYear: 3.89,
      sinceInception: 3.67
    },
    riskMetrics: {
      standardDeviation: 0.5,
      beta: 0.12,
      sharpeRatio: 0.45,
      alpha: 0.23
    }
  },
  {
    fundName: "SBI Liquid Fund",
    category: "Liquid",
    fundHouse: "SBI",
    benchmark: "CRISIL Liquid Fund Index",
    aum: 78901200000,
    expenseRatio: 0.38,
    riskLevel: "Low",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 2897.45 },
      { date: new Date('2023-02-01'), nav: 2897.67 },
      { date: new Date('2023-03-01'), nav: 2897.89 },
      { date: new Date('2023-04-01'), nav: 2898.01 },
      { date: new Date('2023-05-01'), nav: 2898.23 },
      { date: new Date('2023-06-01'), nav: 2898.45 },
      { date: new Date('2023-07-01'), nav: 2898.67 },
      { date: new Date('2023-08-01'), nav: 2898.89 },
      { date: new Date('2023-09-01'), nav: 2899.01 },
      { date: new Date('2023-10-01'), nav: 2899.23 },
      { date: new Date('2023-11-01'), nav: 2899.45 },
      { date: new Date('2023-12-01'), nav: 2899.67 }
    ],
    returns: {
      oneYear: 3.78,
      threeYear: 4.23,
      fiveYear: 4.01,
      sinceInception: 3.89
    },
    riskMetrics: {
      standardDeviation: 0.4,
      beta: 0.1,
      sharpeRatio: 0.48,
      alpha: 0.28
    }
  },
  {
    fundName: "ICICI Prudential Liquid Fund",
    category: "Liquid",
    fundHouse: "ICICI Prudential",
    benchmark: "CRISIL Liquid Fund Index",
    aum: 89012300000,
    expenseRatio: 0.42,
    riskLevel: "Low",
    navHistory: [
      { date: new Date('2023-01-01'), nav: 3456.78 },
      { date: new Date('2023-02-01'), nav: 3457.01 },
      { date: new Date('2023-03-01'), nav: 3457.23 },
      { date: new Date('2023-04-01'), nav: 3457.45 },
      { date: new Date('2023-05-01'), nav: 3457.67 },
      { date: new Date('2023-06-01'), nav: 3457.89 },
      { date: new Date('2023-07-01'), nav: 3458.12 },
      { date: new Date('2023-08-01'), nav: 3458.34 },
      { date: new Date('2023-09-01'), nav: 3458.56 },
      { date: new Date('2023-10-01'), nav: 3458.78 },
      { date: new Date('2023-11-01'), nav: 3459.01 },
      { date: new Date('2023-12-01'), nav: 3459.23 }
    ],
    returns: {
      oneYear: 3.67,
      threeYear: 4.08,
      fiveYear: 3.95,
      sinceInception: 3.82
    },
    riskMetrics: {
      standardDeviation: 0.45,
      beta: 0.11,
      sharpeRatio: 0.46,
      alpha: 0.25
    }
  }
];

module.exports = sampleFunds;
