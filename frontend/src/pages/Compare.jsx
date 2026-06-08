import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  MagnifyingGlassIcon,
  XMarkIcon,
  PlusIcon,
  ChartBarIcon,
  CurrencyDollarIcon,
  StarIcon,
  ArrowsRightLeftIcon
} from '@heroicons/react/24/outline';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, LineChart, Line } from 'recharts';
import { fundAPI, formatCurrency, formatPercentage, getRiskColor, getReturnColor } from '../services/api';

const Compare = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedFunds, setSelectedFunds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [comparisonData, setComparisonData] = useState(null);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm) {
        searchFunds();
      } else {
        setSearchResults([]);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const searchFunds = async () => {
    if (!searchTerm.trim()) return;

    try {
      setSearchLoading(true);
      const response = await fundAPI.searchFunds(searchTerm);
      setSearchResults(response.data);
    } catch (error) {
      console.error('Error searching funds:', error);
    } finally {
      setSearchLoading(false);
    }
  };

  const addFundToComparison = (fund) => {
    if (selectedFunds.length >= 5) {
      alert('You can compare maximum 5 funds at a time');
      return;
    }

    if (selectedFunds.some(f => f._id === fund._id)) {
      alert('This fund is already added for comparison');
      return;
    }

    setSelectedFunds(prev => [...prev, fund]);
    setSearchTerm('');
    setSearchResults([]);
  };

  const removeFundFromComparison = (fundId) => {
    setSelectedFunds(prev => prev.filter(f => f._id !== fundId));
  };

  const performComparison = async () => {
    if (selectedFunds.length < 2) {
      alert('Please select at least 2 funds to compare');
      return;
    }

    try {
      setLoading(true);
      const fundIds = selectedFunds.map(f => f._id);
      const response = await fundAPI.compareFunds({ fundIds });
      setComparisonData(response.data);
    } catch (error) {
      console.error('Error comparing funds:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRadarData = () => {
    if (!comparisonData?.funds) return [];

    const metrics = ['returns', 'risk', 'expense', 'sharpe'];
    return metrics.map(metric => {
      const dataPoint = { metric };
      
      comparisonData.funds.forEach(fund => {
        switch (metric) {
          case 'returns':
            dataPoint[fund.fundName || fund.name || 'Fund'] = fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns?.fiveYear || 0;
            break;
          case 'risk':
            // Invert risk so lower risk shows as higher value
            dataPoint[fund.fundName || fund.name || 'Fund'] = 20 - (fund.riskMetrics?.standardDeviation || fund.standardDeviation || 0);
            break;
          case 'expense':
            // Invert expense so lower expense shows as higher value
            dataPoint[fund.fundName || fund.name || 'Fund'] = 3 - (fund.expenseRatio || 0);
            break;
          case 'sharpe':
            dataPoint[fund.fundName || fund.name || 'Fund'] = (fund.riskMetrics?.sharpeRatio || fund.sharpeRatio || 0) * 10; // Scale for visibility
            break;
        }
      });
      
      return dataPoint;
    });
  };

  const getPerformanceData = () => {
    if (!comparisonData?.funds) return [];

    return comparisonData.funds.map(fund => ({
      name: (fund.fundName || fund.name || 'Fund').split(' ')[0],
      returns1Y: fund.returns?.['1y'] || fund.returns?.['1Y'] || fund.returns?.oneYear || 0,
      returns3Y: fund.returns?.['3y'] || fund.returns?.['3Y'] || fund.returns?.threeYear || 0,
      returns5Y: fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns?.fiveYear || 0
    }));
  };

  const getRiskReturnData = () => {
    if (!comparisonData?.funds) return [];

    return comparisonData.funds.map(fund => ({
      name: (fund.fundName || fund.name || 'Fund').split(' ')[0],
      risk: fund.riskMetrics?.standardDeviation || fund.standardDeviation || 0,
      returns: fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns?.fiveYear || 0,
      sharpe: fund.riskMetrics?.sharpeRatio || fund.sharpeRatio || 0
    }));
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Compare Funds</h1>
        <p className="text-gray-600">Compare mutual funds side by side to make informed decisions</p>
      </div>

      {/* Search and Selection */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Search and Add Funds (Max 5)
          </label>
          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search funds by name or fund house..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            {searchLoading && (
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                <div className="loading-spinner h-5 w-5"></div>
              </div>
            )}
          </div>
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="border border-gray-200 rounded-lg max-h-48 overflow-y-auto">
            {searchResults.map((fund) => (
              <div
                key={fund._id}
                className="flex justify-between items-center p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                onClick={() => addFundToComparison(fund)}
              >
                <div>
                  <p className="font-medium text-gray-900">{fund.fundName || fund.name}</p>
                  <p className="text-sm text-gray-600">{fund.fundHouse} • {fund.category}</p>
                </div>
                <PlusIcon className="h-5 w-5 text-blue-600" />
              </div>
            ))}
          </div>
        )}

        {/* Selected Funds */}
        {selectedFunds.length > 0 && (
          <div className="mt-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700">
                Selected Funds ({selectedFunds.length}/5)
              </span>
              <button
                onClick={() => setSelectedFunds([])}
                className="text-sm text-red-600 hover:text-red-800"
              >
                Clear All
              </button>
            </div>
            <div className="space-y-2">
              {selectedFunds.map((fund) => (
                <div
                  key={fund._id}
                  className="flex justify-between items-center p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-gray-900">{fund.fundName || fund.name}</p>
                    <p className="text-sm text-gray-600">{fund.fundHouse} • {fund.category}</p>
                  </div>
                  <button
                    onClick={() => removeFundFromComparison(fund._id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <XMarkIcon className="h-5 w-5" />
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={performComparison}
              disabled={selectedFunds.length < 2 || loading}
              className="w-full mt-4 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
            >
              {loading ? 'Comparing...' : 'Compare Funds'}
            </button>
          </div>
        )}
      </div>

      {/* Comparison Results */}
      {comparisonData && (
        <div className="space-y-6">
          {/* Summary Table */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Comparison Summary</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4">Metric</th>
                    {comparisonData.funds.map((fund, index) => (
                      <th key={fund._id} className="text-center py-3 px-4">
                        <div>
                          <p className="font-medium">{(fund.fundName || fund.name || 'Fund').split(' ')[0]}</p>
                          <p className="text-xs text-gray-500">{fund.category}</p>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b">
                    <td className="py-3 px-4 font-medium">5Y Returns</td>
                    {comparisonData.funds.map((fund) => {
                      const returnVal = fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns?.fiveYear;
                      return (
                        <td key={fund._id} className={`text-center py-3 px-4 font-semibold ${getReturnColor(returnVal)}`}>
                          {formatPercentage(returnVal)}
                        </td>
                      )
                    })}
                  </tr>
                  <tr className="border-b">
                    <td className="py-3 px-4 font-medium">Expense Ratio</td>
                    {comparisonData.funds.map((fund) => (
                      <td key={fund._id} className="text-center py-3 px-4 font-semibold">
                        {formatPercentage(fund.expenseRatio || fund.expense)}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b">
                    <td className="py-3 px-4 font-medium">Sharpe Ratio</td>
                    {comparisonData.funds.map((fund) => (
                      <td key={fund._id} className="text-center py-3 px-4 font-semibold">
                        {(fund.riskMetrics?.sharpeRatio || fund.sharpeRatio)?.toFixed(2) || 'N/A'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b">
                    <td className="py-3 px-4 font-medium">Risk (Std Dev)</td>
                    {comparisonData.funds.map((fund) => (
                      <td key={fund._id} className="text-center py-3 px-4 font-semibold">
                        {(fund.riskMetrics?.standardDeviation || fund.standardDeviation)?.toFixed(2) || 'N/A'}%
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b">
                    <td className="py-3 px-4 font-medium">Beta</td>
                    {comparisonData.funds.map((fund) => (
                      <td key={fund._id} className="text-center py-3 px-4 font-semibold">
                        {(fund.riskMetrics?.beta || fund.beta)?.toFixed(2) || 'N/A'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-medium">Composite Score</td>
                    {comparisonData.funds.map((fund) => (
                      <td key={fund._id} className="text-center py-3 px-4 font-semibold">
                        <div className="flex items-center justify-center">
                          <StarIcon className="h-4 w-4 text-yellow-500 mr-1" />
                          {fund.compositeScore?.toFixed(2) || 'N/A'}
                        </div>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Performance Comparison Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Returns Comparison</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={getPerformanceData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip formatter={(value) => formatPercentage(value)} />
                <Bar dataKey="returns1Y" fill="#3b82f6" name="1Y Returns" />
                <Bar dataKey="returns3Y" fill="#10b981" name="3Y Returns" />
                <Bar dataKey="returns5Y" fill="#f59e0b" name="5Y Returns" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Risk-Return Analysis */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Risk-Return Analysis</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={getRiskReturnData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Bar yAxisId="left" dataKey="risk" fill="#ef4444" name="Risk (Std Dev)" />
                <Line yAxisId="right" dataKey="returns" stroke="#10b981" strokeWidth={2} name="Returns" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Radar Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Multi-Factor Analysis</h3>
            <ResponsiveContainer width="100%" height={400}>
              <RadarChart data={getRadarData()}>
                <PolarGrid />
                <PolarAngleAxis dataKey="metric" />
                <PolarRadiusAxis />
                {comparisonData.funds.map((fund, index) => (
                  <Radar
                    key={fund._id}
                    name={(fund.fundName || fund.name || 'Fund').split(' ')[0]}
                    dataKey={(fund.fundName || fund.name || 'Fund')}
                    stroke={COLORS[index % COLORS.length]}
                    fill={COLORS[index % COLORS.length]}
                    fillOpacity={0.3}
                  />
                ))}
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
            <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                <span>Returns (Higher is better)</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                <span>Risk (Lower is better)</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                <span>Expense (Lower is better)</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-purple-500 rounded-full mr-2"></div>
                <span>Sharpe (Higher is better)</span>
              </div>
            </div>
          </div>

          {/* Winner Analysis */}
          <div className="bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg shadow p-6 text-white">
            <h3 className="text-lg font-semibold mb-4">Analysis Summary</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <p className="text-blue-100 text-sm mb-1">Best Returns</p>
                <p className="text-xl font-bold">
                  {(comparisonData.funds.reduce((max, fund) => 
                    (fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns?.fiveYear || 0) > 
                    (max.returns?.['5y'] || max.returns?.['5Y'] || max.returns?.fiveYear || 0) ? fund : max
                  ).fundName || comparisonData.funds.reduce((max, fund) => 
                    (fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns?.fiveYear || 0) > 
                    (max.returns?.['5y'] || max.returns?.['5Y'] || max.returns?.fiveYear || 0) ? fund : max
                  ).name || 'Unknown').split(' ')[0]}
                </p>
              </div>
              <div>
                <p className="text-blue-100 text-sm mb-1">Lowest Risk</p>
                <p className="text-xl font-bold">
                  {(comparisonData.funds.reduce((min, fund) => 
                    (fund.riskMetrics?.standardDeviation || fund.standardDeviation || 100) < 
                    (min.riskMetrics?.standardDeviation || min.standardDeviation || 100) ? fund : min
                  ).fundName || comparisonData.funds.reduce((min, fund) => 
                    (fund.riskMetrics?.standardDeviation || fund.standardDeviation || 100) < 
                    (min.riskMetrics?.standardDeviation || min.standardDeviation || 100) ? fund : min
                  ).name || 'Unknown').split(' ')[0]}
                </p>
              </div>
              <div>
                <p className="text-blue-100 text-sm mb-1">Best Overall</p>
                <p className="text-xl font-bold">
                  {(comparisonData.funds.reduce((max, fund) => 
                    (fund.compositeScore || 0) > (max.compositeScore || 0) ? fund : max
                  ).fundName || comparisonData.funds.reduce((max, fund) => 
                    (fund.compositeScore || 0) > (max.compositeScore || 0) ? fund : max
                  ).name || 'Unknown').split(' ')[0]}
                </p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-4">
            <Link
              to="/recommendations"
              className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 text-center transition-colors duration-200"
            >
              Get Personalized Recommendations
            </Link>
            <button
              onClick={() => {
                setSelectedFunds([]);
                setComparisonData(null);
              }}
              className="flex-1 bg-gray-200 text-gray-800 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors duration-200"
            >
              Start New Comparison
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!comparisonData && selectedFunds.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <ArrowsRightLeftIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Start Comparing Funds</h3>
          <p className="text-gray-500 mb-4">Search and add 2-5 funds to compare their performance side by side</p>
        </div>
      )}
    </div>
  );
};

export default Compare;
