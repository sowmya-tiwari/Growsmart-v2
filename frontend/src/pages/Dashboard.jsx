import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  ArrowTrendingUpIcon, 
  CurrencyDollarIcon, 
  ChartBarIcon, 
  BellIcon,
  ArrowTrendingDownIcon,
  LightBulbIcon,
  CalculatorIcon,
  WifiIcon,
  SignalSlashIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts';
import { fundAPI, alertAPI, formatCurrency, formatPercentage } from '../services/api';
import useRealtime from '../hooks/useRealtime';

const Dashboard = () => {
  const [topFunds, setTopFunds] = useState([]);
  const [categoriesSummary, setCategoriesSummary] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [marketOverview, setMarketOverview] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshingMarket, setRefreshingMarket] = useState(false);
  
  // Real-time data
  const { 
    isConnected, 
    connectionStatus, 
    fundUpdates, 
    marketData, 
    alerts: realtimeAlerts 
  } = useRealtime();

  // Debug logging
  useEffect(() => {
    console.log('Dashboard - Connection status:', connectionStatus);
    console.log('Dashboard - Market data:', marketData);
    console.log('Dashboard - Is connected:', isConnected);
  }, [connectionStatus, marketData, isConnected]);

  const refreshMarketData = async () => {
    try {
      setRefreshingMarket(true);
      const response = await fetch('http://localhost:5001/api/market/data');
      const result = await response.json();
      
      if (result.success) {
        console.log('Manual market data refresh:', result.data);
        // The real-time service will automatically update the UI
      }
    } catch (error) {
      console.error('Error refreshing market data:', error);
    } finally {
      setRefreshingMarket(false);
    }
  };

useEffect(() => {
  const loadDashboardData = async () => {
    try {
      console.log('🔄 Loading dashboard data with advanced API...');
      
      // Load all data in parallel for better performance
      const [topFundsResponse, categoriesResponse, alertsResponse, marketStatsResponse] = await Promise.allSettled([
        fundAPI.getTopFunds({ limit: 5 }),
        fundAPI.getCategories(),
        alertAPI.getAlerts({ limit: 5, isRead: false }),
        fundAPI.getMarketStats()
      ]);

      // Process top funds
      if (topFundsResponse.status === 'fulfilled') {
        console.log('✅ Top funds loaded:', topFundsResponse.value.data.funds?.length || 0);
        console.log('📊 Top funds data:', topFundsResponse.value.data);
        setTopFunds(topFundsResponse.value.data.funds || []);
      } else {
        console.warn('⚠️ Top funds failed:', topFundsResponse.reason.message);
        console.error('Full error:', topFundsResponse.reason);
        setTopFunds([]);
      }

      // Process categories
      if (categoriesResponse.status === 'fulfilled') {
        console.log('✅ Categories loaded:', categoriesResponse.value.data.categories?.length || 0);
        console.log('📊 Categories data:', categoriesResponse.value.data);
        const categoriesData = categoriesResponse.value.data.categories || [];
        setCategoriesSummary(Array.isArray(categoriesData) ? categoriesData : []);
      } else {
        console.warn('⚠️ Categories failed:', categoriesResponse.reason.message);
        console.error('Full error:', categoriesResponse.reason);
        setCategoriesSummary([]);
      }

      // Process alerts
      if (alertsResponse.status === 'fulfilled') {
        console.log('✅ Alerts loaded:', alertsResponse.value.data.alerts?.length || 0);
        setAlerts(alertsResponse.value.data.alerts || []);
      } else {
        console.warn('⚠️ Alerts failed:', alertsResponse.reason.message);
        setAlerts([]);
      }

      // Process market stats
      if (marketStatsResponse.status === 'fulfilled') {
        console.log('✅ Market stats loaded');
        console.log('📊 Market stats data:', marketStatsResponse.value.data);
        const stats = marketStatsResponse.value.data.stats;
        setMarketOverview({
          totalFunds: stats.totalFunds || 0,
          avgReturn: stats.avgReturns?.avgReturn1y || 0,
          bestPerformer: topFundsResponse.status === 'fulfilled' ? topFundsResponse.value.data.funds?.[0] : null,
          worstPerformer: topFundsResponse.status === 'fulfilled' ? topFundsResponse.value.data.funds?.[topFundsResponse.value.data.funds?.length - 1] : null,
          totalAUM: stats.totalAUM || 0,
          formattedAUM: stats.totalAUM ? `${(stats.totalAUM / 1000).toFixed(1)}K Cr` : '0',
          categoryBreakdown: stats.categoryBreakdown || [],
          riskBreakdown: stats.riskBreakdown || []
        });
      } else {
        console.warn('⚠️ Market stats failed:', marketStatsResponse.reason.message);
        console.error('Full error:', marketStatsResponse.reason);
        setMarketOverview({
          totalFunds: 0,
          avgReturn: 0,
          bestPerformer: null,
          worstPerformer: null,
          totalAUM: 0,
          formattedAUM: '0',
          categoryBreakdown: [],
          riskBreakdown: []
        });
      }

      console.log('🎉 Dashboard data loaded successfully!');
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Set empty data to prevent crashes
      setTopFunds([]);
      setCategoriesSummary([]);
      setAlerts([]);
      setMarketOverview({
        totalFunds: 0,
        avgReturn: 0,
        bestPerformer: null,
        worstPerformer: null,
        totalAUM: 0,
        formattedAUM: '0',
        categoryBreakdown: [],
        riskBreakdown: []
      });
    } finally {
      setLoading(false);
    }
  };

  loadDashboardData();
}, []);

  const calculateMarketOverview = (funds, categories) => {
    if (!funds.length || !categories.length) {
      return {
        totalFunds: 0,
        avgReturn: 0,
        bestPerformer: null,
        worstPerformer: null,
        totalAUM: 0
      };
    }

    const avgReturn = funds.reduce((sum, fund) => sum + (fund.returns?.['1y'] || fund.returns?.['1Y'] || fund.returns?.['3y'] || fund.returns?.['3Y'] || 0), 0) / funds.length;
    const bestPerformer = funds.reduce((max, fund) => 
      (fund.returns?.['3y'] || fund.returns?.['3Y'] || fund.returns?.['1y'] || fund.returns?.['1Y'] || 0) > (max.returns?.['3y'] || max.returns?.['3Y'] || max.returns?.['1y'] || max.returns?.['1Y'] || 0) ? fund : max
    );
    const worstPerformer = funds.reduce((min, fund) => 
      (fund.returns?.['3y'] || fund.returns?.['3Y'] || fund.returns?.['1y'] || fund.returns?.['1Y'] || 0) < (min.returns?.['3y'] || min.returns?.['3Y'] || min.returns?.['1y'] || min.returns?.['1Y'] || 0) ? fund : min
    );
    const totalAUM = categories.reduce((sum, cat) => sum + (cat.totalAUM || 0), 0);

    return {
      totalFunds: categories.reduce((sum, cat) => sum + cat.count, 0),
      avgReturn: avgReturn.toFixed(2),
      bestPerformer,
      worstPerformer,
      totalAUM
    };
  };

  // Prepare data for charts based on MongoDB schema
  const performanceData = topFunds.map(fund => ({
    name: fund.name?.split(' ')[0] || 'Fund',
    returns: fund.returns?.['3y'] || fund.returns?.['3Y'] || fund.returns?.['1y'] || fund.returns?.['1Y'] || 0,
    sharpe: fund.sharpeRatio || 0,
    aum: fund.aum || 0
  }));

  const categoryData = (categoriesSummary || []).map(cat => ({
    name: cat.name || cat._id || cat.category || 'Unknown',
    value: cat.count || cat.funds || 0,
    avgReturns: cat.avgReturns || 0
  }));

  // Create rolling returns data for line chart
  const rollingReturnsData = topFunds.slice(0, 6).map(fund => ({
    name: fund.name?.split(' ')[0] || 'Fund',
    '1M': fund.rollingReturns?.['1m'] || fund.rollingReturns?.['1M'] || 0,
    '3M': fund.rollingReturns?.['3m'] || fund.rollingReturns?.['3M'] || 0,
    '6M': fund.rollingReturns?.['6m'] || fund.rollingReturns?.['6M'] || 0,
    '1Y': fund.returns?.['1y'] || fund.returns?.['1Y'] || 0,
    '3Y': fund.returns?.['3y'] || fund.returns?.['3Y'] || 0,
    '5Y': fund.returns?.['5y'] || fund.returns?.['5Y'] || 0
  }));

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
          <p className="text-gray-600">Your smart mutual fund analysis overview</p>
        </div>
        
        {/* Real-time Connection Status */}
        <div className="flex items-center space-x-2">
          {isConnected ? (
            <div className="flex items-center text-green-600">
              <WifiIcon className="h-5 w-5 mr-1" />
              <span className="text-sm font-medium">Live</span>
            </div>
          ) : (
            <div className="flex items-center text-gray-400">
              <SignalSlashIcon className="h-5 w-5 mr-1" />
              <span className="text-sm font-medium">Offline</span>
            </div>
          )}
        </div>
      </div>

      {/* Real-time Market Data */}
      {marketData && (
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Live Market Data</h2>
            <button
              onClick={refreshMarketData}
              disabled={refreshingMarket}
              className="flex items-center px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowPathIcon className={`h-4 w-4 mr-1 ${refreshingMarket ? 'animate-spin' : ''}`} />
              {refreshingMarket ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-4 text-white">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm opacity-90">NIFTY 50</p>
                  <p className="text-2xl font-bold">{marketData.nifty?.value?.toFixed(2)}</p>
                </div>
                <div className={`text-right ${marketData.nifty?.change >= 0 ? 'text-green-300' : 'text-red-300'}`}>
                  <p className="text-sm">{marketData.nifty?.change >= 0 ? '+' : ''}{marketData.nifty?.change?.toFixed(2)}</p>
                  <p className="text-xs">{marketData.nifty?.changePercent >= 0 ? '+' : ''}{marketData.nifty?.changePercent}%</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-lg p-4 text-white">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-sm opacity-90">SENSEX</p>
                  <p className="text-2xl font-bold">{marketData.sensex?.value?.toFixed(2)}</p>
                </div>
                <div className={`text-right ${marketData.sensex?.change >= 0 ? 'text-green-300' : 'text-red-300'}`}>
                  <p className="text-sm">{marketData.sensex?.change >= 0 ? '+' : ''}{marketData.sensex?.change?.toFixed(2)}</p>
                  <p className="text-xs">{marketData.sensex?.changePercent >= 0 ? '+' : ''}{marketData.sensex?.changePercent}%</p>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-2 text-xs text-gray-500">
            Last updated: {marketData.timestamp ? new Date(marketData.timestamp).toLocaleTimeString() : 'Unknown'}
            {marketData.source && ` • Source: ${marketData.source}`}
          </div>
        </div>
      )}

      {/* Market Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-blue-100 rounded-lg p-3">
              <ChartBarIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Total Funds</p>
              <p className="text-2xl font-semibold text-gray-900">{marketOverview.totalFunds}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-green-100 rounded-lg p-3">
              <ArrowTrendingUpIcon className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Avg Returns</p>
              <p className="text-2xl font-semibold text-gray-900">{formatPercentage(marketOverview.avgReturn)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-purple-100 rounded-lg p-3">
              <CurrencyDollarIcon className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Total AUM</p>
              <p className="text-2xl font-semibold text-gray-900">
                {marketOverview.formattedAUM || '0'}
              </p>
              <p className="text-xs text-gray-500">
                {marketOverview.totalAUM ? `₹${marketOverview.totalAUM.toLocaleString()} Cr` : ''}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="bg-red-100 rounded-lg p-3">
              <BellIcon className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-600">Active Alerts</p>
              <p className="text-2xl font-semibold text-gray-900">{alerts.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Top Performance Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Performing Funds</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={performanceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value) => formatPercentage(value)} />
              <Bar dataKey="returns" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Category Distribution */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Fund Categories</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value, name) => [`${value} funds`, name]} />
              <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ paddingTop: "20px" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Rolling Returns Chart */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Rolling Returns Analysis</h2>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={rollingReturnsData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip formatter={(value) => formatPercentage(value)} />
            <Legend />
            <Line type="monotone" dataKey="1M" stroke="#8884d8" strokeWidth={2} name="1M" />
            <Line type="monotone" dataKey="3M" stroke="#82ca9d" strokeWidth={2} name="3M" />
            <Line type="monotone" dataKey="6M" stroke="#ffc658" strokeWidth={2} name="6M" />
            <Line type="monotone" dataKey="1Y" stroke="#ff7c7c" strokeWidth={3} name="1Y" />
            <Line type="monotone" dataKey="3Y" stroke="#38a169" strokeWidth={3} name="3Y" />
            <Line type="monotone" dataKey="5Y" stroke="#27ae60" strokeWidth={3} name="5Y" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Mutual Funds Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Category Breakdown */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Category Breakdown</h2>
          <div className="space-y-3">
            {marketOverview.categoryBreakdown?.map((category, index) => (
              <div key={category._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className={`w-4 h-4 rounded-full`} style={{ backgroundColor: COLORS[index % COLORS.length] }}></div>
                  <span className="text-sm font-medium text-gray-900">{category._id}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600">{category.count} funds</span>
                  <div className="w-20 bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full" 
                      style={{ width: `${(category.count / marketOverview.totalFunds) * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-xs text-gray-500">
                    {((category.count / marketOverview.totalFunds) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Risk Breakdown */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Risk Distribution</h2>
          <div className="space-y-3">
            {marketOverview.riskBreakdown?.map((risk, index) => {
              const riskColors = {
                'High': '#ef4444',
                'Medium': '#f59e0b', 
                'Low': '#10b981'
              };
              return (
                <div key={risk._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="w-4 h-4 rounded-full" 
                      style={{ backgroundColor: riskColors[risk._id] || '#6b7280' }}
                    ></div>
                    <span className="text-sm font-medium text-gray-900">{risk._id} Risk</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-600">{risk.count} funds</span>
                    <div className="w-20 bg-gray-200 rounded-full h-2">
                      <div 
                        className="h-2 rounded-full" 
                        style={{ 
                          width: `${(risk.count / marketOverview.totalFunds) * 100}%`,
                          backgroundColor: riskColors[risk._id] || '#6b7280'
                        }}
                      ></div>
                    </div>
                    <span className="text-xs text-gray-500">
                      {((risk.count / marketOverview.totalFunds) * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top Funds and Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Funds List */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Top Funds</h2>
            <Link to="/funds" className="text-blue-600 hover:text-blue-800 text-sm">
              View All →
            </Link>
          </div>
          <div className="space-y-3">
            {topFunds.slice(0, 5).map((fund, index) => (
              <div key={fund._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="bg-blue-100 text-blue-600 rounded-full w-8 h-8 flex items-center justify-center font-semibold">
                    {index + 1}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{fund.name}</p>
                    <p className="text-sm text-gray-500">{fund.category}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-green-600">{formatPercentage(fund.returns?.['3y'] || fund.returns?.['3Y'] || fund.returns?.['1y'] || fund.returns?.['1Y'])}</p>
                  <p className="text-xs text-gray-500">3Y/1Y Returns</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Alerts */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Recent Alerts</h2>
            <Link to="/alerts" className="text-blue-600 hover:text-blue-800 text-sm">
              View All →
            </Link>
          </div>
          <div className="space-y-3">
            {alerts.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No new alerts</p>
            ) : (
              alerts.slice(0, 5).map((alert) => (
                <div key={alert._id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg">
                  <BellIcon className="h-5 w-5 text-yellow-500 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium text-gray-900 text-sm">{alert.title}</p>
                    <p className="text-xs text-gray-600 mt-1">{alert.message}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(alert.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="mt-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg shadow-lg p-6 text-white">
        <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Link 
            to="/recommendations" 
            className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-4 text-center transition-colors"
          >
            <LightBulbIcon className="h-8 w-8 mx-auto mb-2" />
            <p className="text-sm">Get Recommendations</p>
          </Link>
          <Link 
            to="/sip-calculator" 
            className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-4 text-center transition-colors"
          >
            <CalculatorIcon className="h-8 w-8 mx-auto mb-2" />
            <p className="text-sm">SIP Calculator</p>
          </Link>
          <Link 
            to="/compare" 
            className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-4 text-center transition-colors"
          >
            <ArrowTrendingUpIcon className="h-8 w-8 mx-auto mb-2" />
            <p className="text-sm">Compare Funds</p>
          </Link>
          <Link 
            to="/chat" 
            className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg p-4 text-center transition-colors"
          >
            <BellIcon className="h-8 w-8 mx-auto mb-2" />
            <p className="text-sm">AI Assistant</p>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
