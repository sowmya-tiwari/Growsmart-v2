import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { 
  ArrowLeftIcon,
  StarIcon,
  ChartBarIcon,
  CurrencyDollarIcon,
  BuildingLibraryIcon,
  ExclamationTriangleIcon,
  ArrowTrendingUpIcon,
  InformationCircleIcon,
  WifiIcon,
  SignalSlashIcon,
  ArrowTrendingDownIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart, BarChart, Bar } from 'recharts';
import { fundAPI, predictionAPI, amfiAPI, formatCurrency, formatPercentage, getRiskColor, getReturnColor } from '../services/api';
import useRealtime from '../hooks/useRealtime';

const FundDetail = () => {
  const { id } = useParams();
  const [fund, setFund] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [lastUpdate, setLastUpdate] = useState(null);
  const [error, setError] = useState(null);
  const [historicalData, setHistoricalData] = useState([]);
  const [comparableFunds, setComparableFunds] = useState([]);
  const [riskAnalysis, setRiskAnalysis] = useState(null);
  
  // Real-time data
  const { isConnected, fundUpdates, requestFundData } = useRealtime();

  // Load fund details with AMFI fallback
  const loadFundDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Try AMFI API first
      let fundData = null;
      try {
        fundData = await amfiAPI.getAMFIFundByCode(id);
        console.log('✅ Fund data from AMFI:', fundData);
      } catch (amfiError) {
        console.log('⚠️ AMFI failed, trying regular API:', amfiError.message);
        try {
          fundData = await fundAPI.getFundById(id);
          console.log('✅ Fund data from regular API:', fundData);
        } catch (regularError) {
          console.error('❌ Both APIs failed:', regularError.message);
          throw regularError;
        }
      }
      
      setFund(fundData);
      
      // Load additional data
      if (fundData) {
        loadHistoricalData(id);
        loadComparableFunds(fundData);
        performRiskAnalysis(fundData);
        loadPrediction(fundData);
      }
      
    } catch (err) {
      console.error('❌ Error loading fund details:', err);
      setError(err.message || 'Failed to load fund details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  // Load historical NAV data
  const loadHistoricalData = async (fundId) => {
    try {
      const response = await fundAPI.getFundPerformance(fundId, '1Y');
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

  // Get risk recommendation
  const getRiskRecommendation = (fund) => {
    const riskScore = calculateRiskScore(fund);
    
    if (riskScore <= 30) {
      return {
        level: 'Conservative',
        message: 'Low risk, suitable for risk-averse investors',
        color: 'green'
      };
    } else if (riskScore <= 50) {
      return {
        level: 'Moderate',
        message: 'Balanced risk-reward profile',
        color: 'yellow'
      };
    } else if (riskScore <= 70) {
      return {
        level: 'Aggressive',
        message: 'Higher risk, potential for higher returns',
        color: 'orange'
      };
    } else {
      return {
        level: 'Very Aggressive',
        message: 'High risk, suitable for experienced investors',
        color: 'red'
      };
    }
  };

  // Load prediction
  const loadPrediction = async (fundData) => {
    if (!fundData) return;
    
    try {
      setPredictionLoading(true);
      const response = await predictionAPI.predictNAV(fundData._id, 12);
      setPrediction(response.data);
    } catch (error) {
      console.error('Error loading prediction:', error);
      setPrediction(null);
    } finally {
      setPredictionLoading(false);
    }
  };

  useEffect(() => {
    loadFundDetails();
  }, [loadFundDetails]);

  // Handle real-time fund updates
  useEffect(() => {
    const relevantUpdate = fundUpdates.find(update => update.fundId === id);
    if (relevantUpdate && fund) {
      setFund(prev => ({
        ...prev,
        nav: relevantUpdate.nav,
        lastUpdated: new Date(relevantUpdate.timestamp)
      }));
      setLastUpdate(new Date(relevantUpdate.timestamp));
    }
  }, [fundUpdates, id, fund]);

  // Request real-time data when connected
  useEffect(() => {
    if (isConnected && id) {
      requestFundData(id);
    }
  }, [isConnected, id, requestFundData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  if (!fund) {
    return (
      <div className="text-center py-12">
        <ExclamationTriangleIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Fund not found</h3>
        <p className="text-gray-500 mb-4">The fund you're looking for doesn't exist</p>
        <Link to="/funds" className="text-blue-600 hover:text-blue-800">
          Back to Funds
        </Link>
      </div>
    );
  }

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <ArrowTrendingUpIcon className="h-8 w-8 text-green-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">5Y Returns</p>
              <p className={`text-2xl font-bold ${getReturnColor(fund.returns?.fiveYear)}`}>
                {formatPercentage(fund.returns?.fiveYear)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <CurrencyDollarIcon className="h-8 w-8 text-blue-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">Expense Ratio</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatPercentage(fund.expenseRatio)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <ChartBarIcon className="h-8 w-8 text-purple-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">Sharpe Ratio</p>
              <p className="text-2xl font-bold text-gray-900">
                {fund.riskMetrics?.sharpeRatio?.toFixed(2) || 'N/A'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <BuildingLibraryIcon className="h-8 w-8 text-orange-600 mr-3" />
            <div>
              <p className="text-sm text-gray-600">AUM</p>
              <p className="text-2xl font-bold text-gray-900">
                {fund.aum ? `${(fund.aum / 10000000000).toFixed(0)}K Cr` : 'N/A'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Returns Breakdown */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Returns Analysis</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-1">1 Year</p>
            <p className={`text-xl font-bold ${getReturnColor(fund.returns?.oneYear)}`}>
              {formatPercentage(fund.returns?.oneYear)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-1">3 Years</p>
            <p className={`text-xl font-bold ${getReturnColor(fund.returns?.threeYear)}`}>
              {formatPercentage(fund.returns?.threeYear)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-1">5 Years</p>
            <p className={`text-xl font-bold ${getReturnColor(fund.returns?.fiveYear)}`}>
              {formatPercentage(fund.returns?.fiveYear)}
            </p>
          </div>
          <div className="text-center">
            <p className="text-sm text-gray-600 mb-1">Since Inception</p>
            <p className={`text-xl font-bold ${getReturnColor(fund.returns?.sinceInception)}`}>
              {formatPercentage(fund.returns?.sinceInception)}
            </p>
          </div>
        </div>
      </div>

      {/* Risk Metrics */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk Analysis</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <p className="text-sm text-gray-600 mb-1">Standard Deviation</p>
            <p className="text-xl font-bold text-gray-900">
              {fund.riskMetrics?.standardDeviation?.toFixed(2) || 'N/A'}%
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {fund.riskMetrics?.standardDeviation < 10 ? 'Low Volatility' : 
               fund.riskMetrics?.standardDeviation < 15 ? 'Medium Volatility' : 'High Volatility'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Beta</p>
            <p className="text-xl font-bold text-gray-900">
              {fund.riskMetrics?.beta?.toFixed(2) || 'N/A'}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {fund.riskMetrics?.beta < 1 ? 'Less Volatile than Market' : 'More Volatile than Market'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Alpha</p>
            <p className="text-xl font-bold text-gray-900">
              {fund.riskMetrics?.alpha?.toFixed(2) || 'N/A'}%
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {fund.riskMetrics?.alpha > 0 ? 'Outperforming Benchmark' : 'Underperforming Benchmark'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPerformance = () => {
    if (!performance) {
      return (
        <div className="text-center py-12">
          <p className="text-gray-500">Performance data not available</p>
        </div>
      );
    }

    const chartData = performance.navHistory.map(nav => ({
      date: new Date(nav.date).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
      nav: nav.nav
    }));

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">NAV Performance</h3>
          <ResponsiveContainer width="100%" height={400}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip 
                formatter={(value) => [`₹${value.toFixed(2)}`, 'NAV']}
                labelFormatter={(label) => `Date: ${label}`}
              />
              <Area 
                type="monotone" 
                dataKey="nav" 
                stroke="#3b82f6" 
                fill="#3b82f6" 
                fillOpacity={0.3}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Performance Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-2">Current NAV</p>
              <p className="text-2xl font-bold text-gray-900">
                ₹{performance.currentNav?.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">Period</p>
              <p className="text-2xl font-bold text-gray-900">
                {performance.period}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderPrediction = () => {
    if (!prediction) {
      return (
        <div className="text-center py-12">
          <button
            onClick={generatePrediction}
            disabled={predictionLoading}
            className="bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {predictionLoading ? 'Generating...' : 'Generate AI Prediction'}
          </button>
          <p className="text-gray-500 mt-4 text-sm">
            Get AI-powered predictions for future NAV performance
          </p>
        </div>
      );
    }

    const chartData = [
      ...(prediction?.historicalData || []).map(nav => ({
        date: new Date(nav.date).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        nav: nav.nav,
        type: 'Historical'
      })),
      ...(prediction?.predictions || []).map(pred => ({
        date: new Date(pred.date).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        nav: pred.predictedNAV,
        type: 'Predicted'
      }))
    ];

    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">AI-Powered NAV Prediction</h3>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip 
                formatter={(value) => [`₹${value.toFixed(2)}`, 'NAV']}
                labelFormatter={(label) => `Date: ${label}`}
              />
              <Line 
                type="monotone" 
                dataKey="nav" 
                stroke="#3b82f6" 
                strokeWidth={2}
                dot={{ fill: '#3b82f6' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Prediction Summary</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-1">Current NAV</p>
              <p className="text-xl font-bold text-gray-900">
                ₹{prediction.summary?.currentNAV?.toFixed(2) || 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Predicted NAV (12 months)</p>
              <p className="text-xl font-bold text-blue-600">
                ₹{prediction.summary?.predictedNAV?.toFixed(2) || 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Expected Return</p>
              <p className="text-xl font-bold text-green-600">
                {formatPercentage(prediction.summary?.predictedReturn)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Confidence Score</p>
              <p className="text-xl font-bold text-gray-900">
                {prediction.summary?.confidence ? `${(prediction.summary.confidence * 100).toFixed(0)}%` : 'N/A'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start">
            <InformationCircleIcon className="h-5 w-5 text-blue-600 mt-0.5 mr-2" />
            <div>
              <h4 className="text-sm font-medium text-blue-900">About this prediction</h4>
              <p className="text-xs text-blue-700 mt-1">
                {prediction?.disclaimer || 'This prediction is based on historical data and should not be considered as investment advice.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <Link to="/funds" className="flex items-center text-blue-600 hover:text-blue-800 mb-4">
          <ArrowLeftIcon className="h-4 w-4 mr-1" />
          Back to Funds
        </Link>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{fund.fundName}</h1>
            <div className="flex items-center space-x-4 text-sm text-gray-600">
              <span>{fund.fundHouse}</span>
              <span>•</span>
              <span>{fund.category}</span>
              <span>•</span>
              <div className={`px-2 py-1 rounded-full text-xs font-medium ${getRiskColor(fund.riskLevel)}`}>
                {fund.riskLevel} Risk
              </div>
              {isConnected && (
                <div className="flex items-center text-green-600">
                  <WifiIcon className="h-4 w-4 mr-1" />
                  <span className="text-xs">Live</span>
                </div>
              )}
            </div>
            {lastUpdate && (
              <p className="text-xs text-gray-500 mt-1">
                Last updated: {lastUpdate.toLocaleTimeString()}
              </p>
            )}
          </div>
          <div className="text-right">
            <div className="flex items-center">
              <StarIcon className="h-5 w-5 text-yellow-500 mr-1" />
              <span className="text-lg font-semibold text-gray-900">
                {fund.compositeScore?.toFixed(2)}
              </span>
            </div>
            <p className="text-sm text-gray-500">Composite Score</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'overview', name: 'Overview' },
              { id: 'performance', name: 'Performance' },
              { id: 'prediction', name: 'AI Prediction' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'performance' && renderPerformance()}
          {activeTab === 'prediction' && renderPrediction()}
        </div>
      </div>

      {/* Additional Info */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Fund Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-gray-600 mb-1">Benchmark</p>
            <p className="font-medium text-gray-900">{fund.benchmark}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Launch Date</p>
            <p className="font-medium text-gray-900">
              {fund.navHistory?.[0] ? new Date(fund.navHistory[0].date).toLocaleDateString() : 'N/A'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Fund Manager</p>
            <p className="font-medium text-gray-900">Information not available</p>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Last Updated</p>
            <p className="font-medium text-gray-900">
              {new Date(fund.lastUpdated).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FundDetail;
