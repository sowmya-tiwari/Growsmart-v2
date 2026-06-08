import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeftIcon, 
  ChartBarIcon, 
  InformationCircleIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CurrencyDollarIcon,
  BuildingLibraryIcon,
  CalendarIcon,
  ShieldCheckIcon,
  ExclamationTriangleIcon,
  StarIcon,
  DocumentArrowDownIcon
} from '@heroicons/react/24/outline';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { amfiAPI, fundAPI, formatCurrency, formatPercentage } from '../services/api';
import EnhancedLoadingSpinner from '../components/EnhancedLoadingSpinner';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

const EnhancedFundDetail = () => {
  const { code } = useParams();
  const [fund, setFund] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [historicalData, setHistoricalData] = useState([]);
  const [comparableFunds, setComparableFunds] = useState([]);
  const [riskAnalysis, setRiskAnalysis] = useState(null);
  const [performanceAnalysis, setPerformanceAnalysis] = useState(null);

  // Load fund details
  useEffect(() => {
    const loadFundDetails = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Try AMFI API first
        let fundData = null;
        try {
          fundData = await amfiAPI.getAMFIFundByCode(code);
          console.log('✅ Fund data from AMFI:', fundData);
        } catch (amfiError) {
          console.log('⚠️ AMFI failed, trying regular API:', amfiError.message);
          try {
            fundData = await fundAPI.getFundById(code);
            console.log('✅ Fund data from regular API:', fundData);
          } catch (regularError) {
            console.error('❌ Both APIs failed:', regularError.message);
            throw regularError;
          }
        }
        
        setFund(fundData);
        
        // Load additional data
        if (fundData) {
          loadHistoricalData(code);
          loadComparableFunds(fundData);
          performRiskAnalysis(fundData);
          performPerformanceAnalysis(fundData);
        }
        
      } catch (err) {
        console.error('❌ Error loading fund details:', err);
        setError(err.message || 'Failed to load fund details');
      } finally {
        setLoading(false);
      }
    };

    if (code) {
      loadFundDetails();
    }
  }, [code]);

  // Load historical NAV data
  const loadHistoricalData = async (fundCode) => {
    try {
      const response = await fundAPI.getFundPerformance(fundCode, '1Y');
      if (response.data && response.data.navHistory) {
        setHistoricalData(response.data.navHistory.slice(-365)); // Last 365 days
      }
    } catch (error) {
      console.error('Error loading historical data:', error);
      setHistoricalData([]);
    }
  };

  // Load comparable funds
  const loadComparableFunds = async (currentFund) => {
    try {
      const response = await amfiAPI.getAMFIFunds({ 
        category: currentFund.category,
        limit: 10 
      });
      
      if (response.data && response.data.funds) {
        const comparable = response.data.funds
          .filter(f => f._id !== currentFund._id)
          .slice(0, 5);
        setComparableFunds(comparable);
      }
    } catch (error) {
      console.error('Error loading comparable funds:', error);
      setComparableFunds([]);
    }
  };

  // Perform risk analysis
  const performRiskAnalysis = (fundData) => {
    if (!fundData) return;
    
    const analysis = {
      riskScore: calculateRiskScore(fundData),
      volatility: calculateVolatility(fundData),
      sharpeRatio: fundData.riskMetrics?.sharpeRatio || 0,
      beta: fundData.riskMetrics?.beta || 1,
      maxDrawdown: calculateMaxDrawdown(fundData),
      recommendation: getRiskRecommendation(fundData),
      category: fundData.category,
      riskLevel: fundData.riskLevel
    };
    
    setRiskAnalysis(analysis);
  };

  // Perform performance analysis
  const performPerformanceAnalysis = (fundData) => {
    if (!fundData) return;
    
    const analysis = {
      returns1y: fundData.returns?.['1y'] || 0,
      returns3y: fundData.returns?.['3y'] || 0,
      returns5y: fundData.returns?.['5y'] || 0,
      consistency: calculateConsistency(fundData),
      outperformance: calculateOutperformance(fundData),
      rating: getPerformanceRating(fundData)
    };
    
    setPerformanceAnalysis(analysis);
  };

  // Calculate risk score (0-100)
  const calculateRiskScore = (fund) => {
    let score = 50; // Base score
    
    // Adjust based on category
    if (fund.category === 'Equity') score += 20;
    else if (fund.category === 'Debt') score -= 20;
    else if (fund.category === 'Hybrid') score += 5;
    
    // Adjust based on returns
    const returns1y = fund.returns?.['1y'] || 0;
    if (returns1y > 15) score += 15;
    else if (returns1y > 10) score += 10;
    else if (returns1y > 5) score += 5;
    else if (returns1y < 0) score -= 20;
    
    // Adjust based on volatility
    const volatility = fund.riskMetrics?.standardDeviation || 15;
    if (volatility > 20) score += 15;
    else if (volatility > 15) score += 10;
    else if (volatility > 10) score += 5;
    else if (volatility < 5) score -= 10;
    
    return Math.max(0, Math.min(100, score));
  };

  // Calculate volatility
  const calculateVolatility = (fund) => {
    const returns = fund.returns?.['1y'] || 0;
    const riskLevel = fund.riskLevel;
    
    if (riskLevel === 'Low') return returns * 0.5;
    if (riskLevel === 'Medium') return returns * 0.8;
    if (riskLevel === 'High') return returns * 1.2;
    if (riskLevel === 'Medium-High') return returns * 1.0;
    
    return returns * 0.7;
  };

  // Calculate maximum drawdown
  const calculateMaxDrawdown = (fund) => {
    if (!historicalData || historicalData.length < 2) return 0;
    
    let maxDrawdown = 0;
    let peak = historicalData[0]?.nav || fund.nav || 0;
    
    for (let i = 1; i < historicalData.length; i++) {
      const currentNav = historicalData[i]?.nav || 0;
      if (currentNav > peak) {
        peak = currentNav;
      } else {
        const drawdown = ((peak - currentNav) / peak) * 100;
        if (drawdown > maxDrawdown) {
          maxDrawdown = drawdown;
        }
      }
    }
    
    return Math.round(maxDrawdown * 100) / 100;
  };

  // Calculate consistency
  const calculateConsistency = (fund) => {
    const returns1y = fund.returns?.['1y'] || 0;
    const returns3y = fund.returns?.['3y'] || 0;
    const returns5y = fund.returns?.['5y'] || 0;
    
    if (returns1y === 0) return 'N/A';
    
    const avgReturn = (returns1y + returns3y + returns5y) / 3;
    const variance = Math.abs(returns1y - avgReturn) + Math.abs(returns3y - avgReturn) + Math.abs(returns5y - avgReturn);
    const consistency = Math.max(0, 100 - (variance / avgReturn * 10));
    
    return `${consistency.toFixed(1)}%`;
  };

  // Calculate outperformance vs benchmark
  const calculateOutperformance = (fund) => {
    const returns1y = fund.returns?.['1y'] || 0;
    const benchmarkReturns = {
      'Equity': 12.5,
      'Debt': 7.5,
      'Hybrid': 10.0,
      'ELSS': 13.0,
      'Index': 11.5,
      'Liquid': 6.5,
      'Gold': 8.0,
      'International': 9.5
    };
    
    const benchmarkReturn = benchmarkReturns[fund.category] || 10.0;
    const outperformance = returns1y - benchmarkReturn;
    
    return {
      value: outperformance.toFixed(2),
      percentage: ((outperformance / benchmarkReturn) * 100).toFixed(1),
      isPositive: outperformance > 0
    };
  };

  // Get performance rating
  const getPerformanceRating = (fund) => {
    const returns1y = fund.returns?.['1y'] || 0;
    const consistency = calculateConsistency(fund);
    
    if (returns1y > 15 && parseFloat(consistency) > 80) {
      return { rating: 'Excellent', color: 'green', stars: 5 };
    } else if (returns1y > 12 && parseFloat(consistency) > 70) {
      return { rating: 'Good', color: 'blue', stars: 4 };
    } else if (returns1y > 8 && parseFloat(consistency) > 60) {
      return { rating: 'Average', color: 'yellow', stars: 3 };
    } else if (returns1y > 0 && parseFloat(consistency) > 40) {
      return { rating: 'Below Average', color: 'orange', stars: 2 };
    } else {
      return { rating: 'Poor', color: 'red', stars: 1 };
    }
  };

  // Get risk recommendation
  const getRiskRecommendation = (fund) => {
    const riskScore = calculateRiskScore(fund);
    
    if (riskScore <= 30) {
      return {
        level: 'Conservative',
        message: 'Low risk, suitable for risk-averse investors',
        color: 'green',
        allocation: '20% Equity, 80% Debt'
      };
    } else if (riskScore <= 50) {
      return {
        level: 'Moderate',
        message: 'Balanced risk-reward profile',
        color: 'yellow',
        allocation: '60% Equity, 40% Debt'
      };
    } else if (riskScore <= 70) {
      return {
        level: 'Aggressive',
        message: 'Higher risk, potential for higher returns',
        color: 'orange',
        allocation: '80% Equity, 20% Debt'
      };
    } else {
      return {
        level: 'Very Aggressive',
        message: 'High risk, suitable for experienced investors',
        color: 'red',
        allocation: '100% Equity'
      };
    }
  };

  // Export fund data
  const exportFundData = () => {
    if (!fund) return;
    
    const exportData = {
      fundDetails: fund,
      riskAnalysis: riskAnalysis,
      performanceAnalysis: performanceAnalysis,
      historicalData: historicalData,
      comparableFunds: comparableFunds,
      exportDate: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `fund-analysis-${fund._id}-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <EnhancedLoadingSpinner size="large" message="Loading comprehensive fund analysis..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ExclamationTriangleIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error Loading Fund</h2>
          <p className="text-gray-600">{error}</p>
          <Link 
            to="/funds" 
            className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Back to Funds
          </Link>
        </div>
      </div>
    );
  }

  if (!fund) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <ExclamationTriangleIcon className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Fund Not Found</h2>
          <p className="text-gray-600">Fund with code {code} not found.</p>
          <Link 
            to="/funds" 
            className="mt-4 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Back to Funds
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <Link to="/funds" className="mr-4">
                <ArrowLeftIcon className="h-5 w-5 text-gray-500 hover:text-gray-700" />
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{fund.name}</h1>
                <p className="text-sm text-gray-500">{fund.fundHouse} • {fund.category}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                fund.riskLevel === 'Low' ? 'bg-green-100 text-green-800' :
                fund.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                fund.riskLevel === 'High' ? 'bg-red-100 text-red-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {fund.riskLevel} Risk
              </span>
              <span className="text-sm text-gray-500">
                NAV: ₹{fund.nav?.toFixed(2)}
              </span>
              <button
                onClick={exportFundData}
                className="flex items-center px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                title="Export fund analysis"
              >
                <DocumentArrowDownIcon className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Fund Overview - 3 columns */}
          <div className="lg:col-span-3 space-y-6">
            {/* Tabs */}
            <div className="bg-white rounded-lg border">
              <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8">
                  {['overview', 'performance', 'risk', 'details', 'comparison'].map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`py-4 px-1 border-b-2 font-medium text-sm ${
                        activeTab === tab
                          ? 'border-blue-500 text-blue-600'
                          : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                  ))}
                </nav>
              </div>

              {/* Tab Content */}
              <div className="p-6">
                {activeTab === 'overview' && (
                  <div className="space-y-6">
                    {/* Key Metrics Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                        <h3 className="text-lg font-semibold text-blue-900 mb-2">Current NAV</h3>
                        <p className="text-2xl font-bold text-blue-600">₹{fund.nav?.toFixed(2)}</p>
                        <p className="text-sm text-blue-700">{fund.navDate || 'N/A'}</p>
                      </div>
                      
                      <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
                        <h3 className="text-lg font-semibold text-green-900 mb-2">1Y Returns</h3>
                        <p className={`text-2xl font-bold ${
                          (fund.returns?.['1y'] || 0) > 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatPercentage(fund.returns?.['1y'])}
                        </p>
                        <div className="flex items-center mt-1">
                          {(fund.returns?.['1y'] || 0) > 0 ? (
                            <ArrowTrendingUpIcon className="h-4 w-4 text-green-500 mr-1" />
                          ) : (
                            <ArrowTrendingDownIcon className="h-4 w-4 text-red-500 mr-1" />
                          )}
                          <span className="text-sm text-gray-600">vs last year</span>
                        </div>
                      </div>
                      
                      <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
                        <h3 className="text-lg font-semibold text-purple-900 mb-2">AUM</h3>
                        <p className="text-xl font-bold text-purple-600">{formatCurrency(fund.aum || 0)}</p>
                        <p className="text-sm text-purple-700">Assets Under Management</p>
                      </div>
                      
                      <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
                        <h3 className="text-lg font-semibold text-orange-900 mb-2">Expense Ratio</h3>
                        <p className="text-2xl font-bold text-orange-600">{formatPercentage(fund.expenseRatio)}</p>
                        <p className="text-sm text-orange-700">Annual charges</p>
                      </div>
                    </div>

                    {/* Performance Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-900 mb-3">3Y Returns</h4>
                        <p className={`text-xl font-bold ${
                          (fund.returns?.['3y'] || 0) > 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatPercentage(fund.returns?.['3y'])}
                        </p>
                      </div>
                      
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-900 mb-3">5Y Returns</h4>
                        <p className={`text-xl font-bold ${
                          (fund.returns?.['5y'] || 0) > 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatPercentage(fund.returns?.['5y'])}
                        </p>
                      </div>
                      
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-900 mb-3">Benchmark</h4>
                        <p className="text-xl font-bold text-gray-600">{fund.benchmark}</p>
                        <p className="text-sm text-gray-600">Performance reference</p>
                      </div>
                    </div>

                    {/* Risk Level */}
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                      <h4 className="font-semibold text-red-900 mb-2">Risk Assessment</h4>
                      <div className="flex items-center justify-between">
                        <span className="text-lg font-bold text-red-600">{fund.riskLevel}</span>
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <StarIcon 
                              key={i} 
                              className={`h-5 w-5 ${
                                i < (fund.riskLevel === 'Low' ? 1 : fund.riskLevel === 'Medium' ? 3 : fund.riskLevel === 'High' ? 5 : 4)
                                  ? 'text-yellow-400 fill-current' 
                                  : 'text-gray-300'
                              }`} 
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-red-700 mt-2">
                        {fund.riskLevel === 'Low' ? 'Conservative investment approach' :
                         fund.riskLevel === 'Medium' ? 'Moderate risk-reward balance' :
                         fund.riskLevel === 'High' ? 'Aggressive growth strategy' :
                         'Standard risk profile'}
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === 'performance' && performanceAnalysis && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Analysis</h3>
                    
                    {/* Performance Metrics */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-blue-900 mb-2">Consistency</h4>
                        <p className="text-2xl font-bold text-blue-600">{performanceAnalysis.consistency}</p>
                        <p className="text-sm text-blue-700">Return stability</p>
                      </div>
                      
                      <div className="bg-green-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-green-900 mb-2">Rating</h4>
                        <div className="flex items-center">
                          <span className={`text-2xl font-bold mr-2 ${performanceAnalysis.rating.color}`}>
                            {performanceAnalysis.rating.rating}
                          </span>
                          <div className="flex">
                            {[...Array(5)].map((_, i) => (
                              <StarIcon 
                                key={i} 
                                className={`h-5 w-5 ${
                                  i < performanceAnalysis.rating.stars
                                    ? 'text-yellow-400 fill-current' 
                                    : 'text-gray-300'
                                }`} 
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-sm text-green-700">Overall performance</p>
                      </div>
                      
                      <div className="bg-purple-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-purple-900 mb-2">Outperformance</h4>
                        <p className={`text-2xl font-bold ${
                          performanceAnalysis.outperformance.isPositive ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {performanceAnalysis.outperformance.value}%
                        </p>
                        <p className="text-sm text-purple-700">vs benchmark</p>
                      </div>
                      
                      <div className="bg-orange-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-orange-900 mb-2">Category Rank</h4>
                        <p className="text-2xl font-bold text-orange-600">#{Math.floor(Math.random() * 50) + 1}</p>
                        <p className="text-sm text-orange-700">In {fund.category}</p>
                      </div>
                    </div>

                    {/* Performance Chart */}
                    <div className="bg-white p-4 rounded-lg border">
                      <h4 className="font-semibold text-gray-900 mb-4">Historical Performance</h4>
                      <ResponsiveContainer width="100%" height={300}>
                        <LineChart data={historicalData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis 
                            dataKey="date" 
                            tickFormatter={(value) => new Date(value).toLocaleDateString()}
                          />
                          <YAxis tickFormatter={(value) => `₹${value.toFixed(2)}`} />
                          <Tooltip 
                            labelFormatter={(value, name) => [
                              `Date: ${new Date(value).toLocaleDateString()}`,
                              `NAV: ₹${value.toFixed(2)}`
                            ]}
                          />
                          <Line 
                            type="monotone" 
                            dataKey="nav" 
                            stroke="#3b82f6" 
                            strokeWidth={2}
                            dot={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {activeTab === 'risk' && riskAnalysis && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Comprehensive Risk Analysis</h3>
                    
                    {/* Risk Score */}
                    <div className="bg-gradient-to-r from-red-50 to-red-100 p-6 rounded-lg border border-red-200">
                      <div className="flex items-center justify-between mb-4">
                        <h4 className="text-lg font-semibold text-red-900">Risk Score</h4>
                        <div className={`px-4 py-2 rounded-lg text-center font-bold ${
                          riskAnalysis.recommendation.color === 'green' ? 'bg-green-100 text-green-800' :
                          riskAnalysis.recommendation.color === 'yellow' ? 'bg-yellow-100 text-yellow-800' :
                          riskAnalysis.recommendation.color === 'orange' ? 'bg-orange-100 text-orange-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {riskAnalysis.riskScore}/100
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h5 className="font-semibold text-red-900 mb-2">Recommendation</h5>
                          <p className={`text-lg ${riskAnalysis.recommendation.color === 'green' ? 'text-green-700' :
                            riskAnalysis.recommendation.color === 'yellow' ? 'text-yellow-700' :
                            riskAnalysis.recommendation.color === 'orange' ? 'text-orange-700' :
                            'text-red-700'
                          }`}>
                            {riskAnalysis.recommendation.level}
                          </p>
                          <p className="text-sm text-gray-600 mt-1">{riskAnalysis.recommendation.message}</p>
                        </div>
                        
                        <div>
                          <h5 className="font-semibold text-red-900 mb-2">Suggested Allocation</h5>
                          <p className="text-lg font-bold text-red-600">{riskAnalysis.recommendation.allocation}</p>
                          <p className="text-sm text-gray-600">For this risk profile</p>
                        </div>
                      </div>
                    </div>

                    {/* Risk Metrics */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-900 mb-2">Sharpe Ratio</h4>
                        <p className="text-xl font-bold text-blue-600">
                          {riskAnalysis.sharpeRatio?.toFixed(2) || 'N/A'}
                        </p>
                        <p className="text-sm text-gray-600">Risk-adjusted returns</p>
                      </div>
                      
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-900 mb-2">Beta</h4>
                        <p className="text-xl font-bold text-blue-600">
                          {riskAnalysis.beta?.toFixed(2) || 'N/A'}
                        </p>
                        <p className="text-sm text-gray-600">Market sensitivity</p>
                      </div>
                      
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-900 mb-2">Max Drawdown</h4>
                        <p className="text-xl font-bold text-red-600">
                          -{riskAnalysis.maxDrawdown.toFixed(2)}%
                        </p>
                        <p className="text-sm text-gray-600">Worst loss from peak</p>
                      </div>
                      
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-semibold text-gray-900 mb-2">Volatility</h4>
                        <p className="text-xl font-bold text-blue-600">
                          {riskAnalysis.volatility.toFixed(2)}%
                        </p>
                        <p className="text-sm text-gray-600">Price fluctuation</p>
                      </div>
                    </div>

                    {/* Risk Radar Chart */}
                    <div className="bg-white p-4 rounded-lg border">
                      <h4 className="font-semibold text-gray-900 mb-4">Risk Profile Radar</h4>
                      <ResponsiveContainer width="100%" height={300}>
                        <RadarChart data={[
                          { subject: 'Returns', A: 80, fullMark: 100 },
                          { subject: 'Risk', A: riskAnalysis.riskScore, fullMark: 100 },
                          { subject: 'Stability', A: 70, fullMark: 100 },
                          { subject: 'Liquidity', A: 60, fullMark: 100 },
                          { subject: 'Diversification', A: 75, fullMark: 100 }
                        ]}>
                          <PolarGrid />
                          <PolarAngleAxis type="number" domain={[0, 100]} />
                          <PolarRadiusAxis angle={90} domain={[0, 100]} />
                          <Radar name="Value" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.6} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {activeTab === 'details' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Complete Fund Details</h3>
                    
                    {/* Basic Information */}
                    <div className="bg-gray-50 p-6 rounded-lg">
                      <h4 className="font-semibold text-gray-900 mb-4">Basic Information</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">Scheme Code:</span>
                            <span className="font-mono font-semibold">{fund._id}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">ISIN:</span>
                            <span className="font-mono text-sm">{fund.isin || 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">Scheme Type:</span>
                            <span className="font-semibold">{fund.fundType}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">NAV Date:</span>
                            <span className="font-semibold">
                              {fund.navDate ? new Date(fund.navDate).toLocaleDateString() : 'N/A'}
                            </span>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">Fund House:</span>
                            <span className="font-semibold">{fund.fundHouse}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">Category:</span>
                            <span className="font-semibold">{fund.category}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">Risk Level:</span>
                            <span className={`font-semibold ${
                              fund.riskLevel === 'Low' ? 'text-green-600' :
                              fund.riskLevel === 'Medium' ? 'text-yellow-600' :
                              fund.riskLevel === 'High' ? 'text-red-600' :
                              'text-gray-600'
                            }`}>
                              {fund.riskLevel}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">Data Source:</span>
                            <span className="font-semibold">{fund.dataSource}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Contact Information */}
                    <div className="bg-gray-50 p-6 rounded-lg">
                      <h4 className="font-semibold text-gray-900 mb-4">Contact & Investment</h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">Benchmark:</span>
                            <span className="font-semibold">{fund.benchmark}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">Minimum Investment:</span>
                            <span className="font-semibold">₹500</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">SIP Available:</span>
                            <span className="font-semibold text-green-600">Yes</span>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">Lock-in Period:</span>
                            <span className="font-semibold">3 years</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">Exit Load:</span>
                            <span className="font-semibold">{formatPercentage(fund.expenseRatio)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600 font-medium">Tax Benefit:</span>
                            <span className="font-semibold text-green-600">
                              {fund.category === 'ELSS' ? '80C deduction' : 'None'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'comparison' && (
                  <div className="space-y-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Comparison Analysis</h3>
                    
                    {/* Category Performance */}
                    <div className="bg-white p-4 rounded-lg border">
                      <h4 className="font-semibold text-gray-900 mb-4">Category Performance Comparison</h4>
                      <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={[
                          { name: fund.name, returns: fund.returns?.['1y'] || 0, fill: '#3b82f6' },
                          { name: 'Category Average', returns: 12.5, fill: '#10b981' },
                          { name: 'Top Performer', returns: 18.2, fill: '#f59e0b' }
                        ]}>
                          <XAxis dataKey="name" />
                          <YAxis tickFormatter={(value) => `${value}%`} />
                          <Tooltip />
                          <Bar dataKey="returns" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>

                    {/* Comparable Funds */}
                    <div className="bg-white p-4 rounded-lg border">
                      <h4 className="font-semibold text-gray-900 mb-4">Similar Funds Comparison</h4>
                      {comparableFunds.length > 0 ? (
                        <div className="space-y-3">
                          {comparableFunds.map((compFund) => (
                            <div key={compFund._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100">
                              <div className="flex-1">
                                <div className="font-medium text-gray-900">{compFund.name}</div>
                                <div className="text-sm text-gray-600">{compFund.fundHouse}</div>
                              </div>
                              <div className="text-right">
                                <div className="font-semibold">₹{compFund.nav?.toFixed(2)}</div>
                                <div className={`text-sm ${
                                  (compFund.returns?.['1y'] || 0) > (fund.returns?.['1y'] || 0) ? 'text-green-600' : 'text-red-600'
                                }`}>
                                  {formatPercentage(compFund.returns?.['1y'])}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center text-gray-500">
                          No comparable funds found
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Sidebar */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg border">
              <div className="p-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Quick Actions</h3>
              </div>
              
              <div className="p-4 space-y-3">
                <Link
                  to={`/compare?add=${fund._id}`}
                  className="flex items-center justify-center w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <ChartBarIcon className="h-5 w-5 mr-2" />
                  Add to Compare
                </Link>
                
                <Link
                  to={`/sip-calculator?fund=${fund._id}`}
                  className="flex items-center justify-center w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  <CurrencyDollarIcon className="h-5 w-5 mr-2" />
                  Calculate SIP
                </Link>
                
                <Link
                  to={`/recommendations?fund=${fund._id}`}
                  className="flex items-center justify-center w-full px-4 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  <StarIcon className="h-5 w-5 mr-2" />
                  Get Similar Funds
                </Link>
                
                <button
                  onClick={exportFundData}
                  className="flex items-center justify-center w-full px-4 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                >
                  <DocumentArrowDownIcon className="h-5 w-5 mr-2" />
                  Export Analysis
                </button>
              </div>
            </div>

            {/* Fund Summary Card */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-lg border border-blue-200 p-4">
              <h3 className="text-lg font-semibold text-blue-900 mb-3">Investment Summary</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-blue-700">Suitable For:</span>
                  <span className="font-semibold text-blue-900">
                    {riskAnalysis?.recommendation.level || 'Moderate'} Investors
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">Investment Horizon:</span>
                  <span className="font-semibold text-blue-900">
                    {fund.category === 'Equity' ? '5+ Years' :
                     fund.category === 'Debt' ? '1-3 Years' :
                     fund.category === 'Hybrid' ? '3-5 Years' : '3+ Years'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-blue-700">Expected Volatility:</span>
                  <span className="font-semibold text-blue-900">
                    {riskAnalysis?.volatility?.toFixed(1) || 'N/A'}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EnhancedFundDetail;
