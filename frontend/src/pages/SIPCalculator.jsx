import { useState } from 'react';
import { 
  CalculatorIcon,
  CurrencyDollarIcon,
  ChartBarIcon,
  ArrowTrendingUpIcon,
  InformationCircleIcon
} from '@heroicons/react/24/outline';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { sipAPI, formatCurrency, formatPercentage } from '../services/api';

const SIPCalculator = () => {
  const [activeTab, setActiveTab] = useState('sip');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [formData, setFormData] = useState({
    monthlyInvestment: 5000,
    expectedReturnRate: 12,
    timePeriod: 10,
    inflationRate: 6,
    lumpsumAmount: 100000,
    targetAmount: 1000000,
    investmentType: 'SIP'
  });

  const [comparisonScenarios, setComparisonScenarios] = useState([
    { name: 'Conservative', monthlyInvestment: 5000, expectedReturnRate: 8, timePeriod: 10 },
    { name: 'Moderate', monthlyInvestment: 5000, expectedReturnRate: 12, timePeriod: 10 },
    { name: 'Aggressive', monthlyInvestment: 5000, expectedReturnRate: 15, timePeriod: 10 }
  ]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: parseFloat(value) || 0 }));
  };

  const calculateSIP = async () => {
    try {
      setLoading(true);
      const response = await sipAPI.calculateSIP({
        monthlyInvestment: formData.monthlyInvestment,
        expectedReturnRate: formData.expectedReturnRate,
        timePeriod: formData.timePeriod,
        inflationRate: formData.inflationRate
      });
      setResults(response.data);
    } catch (error) {
      console.error('Error calculating SIP:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateLumpsum = async () => {
    try {
      setLoading(true);
      const response = await sipAPI.calculateLumpsum({
        lumpsumAmount: formData.lumpsumAmount,
        expectedReturnRate: formData.expectedReturnRate,
        timePeriod: formData.timePeriod,
        inflationRate: formData.inflationRate
      });
      setResults(response.data);
    } catch (error) {
      console.error('Error calculating lumpsum:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTarget = async () => {
    try {
      setLoading(true);
      const response = await sipAPI.calculateTarget({
        targetAmount: formData.targetAmount,
        expectedReturnRate: formData.expectedReturnRate,
        timePeriod: formData.timePeriod,
        investmentType: formData.investmentType
      });
      setResults(response.data);
    } catch (error) {
      console.error('Error calculating target:', error);
    } finally {
      setLoading(false);
    }
  };

  const compareInvestments = async () => {
    try {
      setLoading(true);
      const response = await sipAPI.compareInvestments(comparisonScenarios);
      setResults(response.data);
    } catch (error) {
      console.error('Error comparing investments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCalculate = () => {
    switch (activeTab) {
      case 'sip':
        calculateSIP();
        break;
      case 'lumpsum':
        calculateLumpsum();
        break;
      case 'target':
        calculateTarget();
        break;
      case 'compare':
        compareInvestments();
        break;
      default:
        calculateSIP();
    }
  };

  const getSIPForm = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Monthly Investment (₹)
        </label>
        <input
          type="number"
          value={formData.monthlyInvestment}
          onChange={(e) => handleInputChange('monthlyInvestment', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          min="500"
          max="1000000"
          step="500"
        />
        <p className="text-xs text-gray-500 mt-1">Minimum: ₹500, Maximum: ₹10,00,000</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Expected Return Rate (%)
        </label>
        <input
          type="number"
          value={formData.expectedReturnRate}
          onChange={(e) => handleInputChange('expectedReturnRate', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          min="1"
          max="30"
          step="0.1"
        />
        <p className="text-xs text-gray-500 mt-1">Typical range: 8% - 15%</p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Time Period (Years)
        </label>
        <input
          type="number"
          value={formData.timePeriod}
          onChange={(e) => handleInputChange('timePeriod', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          min="1"
          max="40"
          step="1"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Inflation Rate (%)
        </label>
        <input
          type="number"
          value={formData.inflationRate}
          onChange={(e) => handleInputChange('inflationRate', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          min="0"
          max="20"
          step="0.1"
        />
        <p className="text-xs text-gray-500 mt-1">Current inflation: ~6%</p>
      </div>
    </div>
  );

  const getLumpsumForm = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Lumpsum Investment (₹)
        </label>
        <input
          type="number"
          value={formData.lumpsumAmount}
          onChange={(e) => handleInputChange('lumpsumAmount', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          min="1000"
          max="10000000"
          step="1000"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Expected Return Rate (%)
        </label>
        <input
          type="number"
          value={formData.expectedReturnRate}
          onChange={(e) => handleInputChange('expectedReturnRate', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          min="1"
          max="30"
          step="0.1"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Time Period (Years)
        </label>
        <input
          type="number"
          value={formData.timePeriod}
          onChange={(e) => handleInputChange('timePeriod', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          min="1"
          max="40"
          step="1"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Inflation Rate (%)
        </label>
        <input
          type="number"
          value={formData.inflationRate}
          onChange={(e) => handleInputChange('inflationRate', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          min="0"
          max="20"
          step="0.1"
        />
      </div>
    </div>
  );

  const getTargetForm = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Target Amount (₹)
        </label>
        <input
          type="number"
          value={formData.targetAmount}
          onChange={(e) => handleInputChange('targetAmount', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          min="10000"
          max="100000000"
          step="10000"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Expected Return Rate (%)
        </label>
        <input
          type="number"
          value={formData.expectedReturnRate}
          onChange={(e) => handleInputChange('expectedReturnRate', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          min="1"
          max="30"
          step="0.1"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Time Period (Years)
        </label>
        <input
          type="number"
          value={formData.timePeriod}
          onChange={(e) => handleInputChange('timePeriod', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          min="1"
          max="40"
          step="1"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Investment Type
        </label>
        <select
          value={formData.investmentType}
          onChange={(e) => handleInputChange('investmentType', e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="SIP">SIP (Monthly)</option>
          <option value="Lumpsum">Lumpsum (One-time)</option>
        </select>
      </div>
    </div>
  );

  const getCompareForm = () => (
    <div className="space-y-6">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start">
          <InformationCircleIcon className="h-5 w-5 text-blue-600 mt-0.5 mr-2" />
          <div>
            <h4 className="text-sm font-medium text-blue-900">Comparison Scenarios</h4>
            <p className="text-xs text-blue-700 mt-1">
              Compare different investment scenarios to see how returns vary with different parameters.
            </p>
          </div>
        </div>
      </div>

      {(comparisonScenarios || []).map((scenario, index) => (
        <div key={index} className="border border-gray-200 rounded-lg p-4">
          <h4 className="font-medium text-gray-900 mb-3">{scenario.name}</h4>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Monthly Investment (₹)
              </label>
              <input
                type="number"
                value={scenario.monthlyInvestment}
                onChange={(e) => {
                  const newScenarios = [...comparisonScenarios];
                  newScenarios[index].monthlyInvestment = parseFloat(e.target.value) || 0;
                  setComparisonScenarios(newScenarios);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Return Rate (%)
              </label>
              <input
                type="number"
                value={scenario.expectedReturnRate}
                onChange={(e) => {
                  const newScenarios = [...comparisonScenarios];
                  newScenarios[index].expectedReturnRate = parseFloat(e.target.value) || 0;
                  setComparisonScenarios(newScenarios);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Time Period (Years)
              </label>
              <input
                type="number"
                value={scenario.timePeriod}
                onChange={(e) => {
                  const newScenarios = [...comparisonScenarios];
                  newScenarios[index].timePeriod = parseFloat(e.target.value) || 0;
                  setComparisonScenarios(newScenarios);
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  const renderResults = () => {
    if (!results) return null;

    if (activeTab === 'compare') {
      return (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Comparison Results</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2">Scenario</th>
                    <th className="text-right py-2">Investment</th>
                    <th className="text-right py-2">Future Value</th>
                    <th className="text-right py-2">Returns</th>
                    <th className="text-right py-2">Gain %</th>
                  </tr>
                </thead>
                <tbody>
                  {(results?.comparisons || []).map((comparison, index) => (
                    <tr key={index} className="border-b">
                      <td className="py-2 font-medium">{comparison.name}</td>
                      <td className="text-right">{formatCurrency(comparison.totalInvestment)}</td>
                      <td className="text-right font-semibold">{formatCurrency(comparison.futureValue)}</td>
                      <td className="text-right text-green-600">{formatCurrency(comparison.totalReturns)}</td>
                      <td className="text-right">{formatPercentage(comparison.wealthGainPercentage)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 p-4 bg-green-50 rounded-lg">
              <p className="text-sm text-green-800">
                <strong>Best Scenario:</strong> {results.bestScenario?.name} with {formatCurrency(results.bestScenario?.futureValue)} future value
              </p>
            </div>
          </div>
        </div>
      );
    }

    // Handle target amount calculation results
    if (activeTab === 'target') {
      return (
        <div className="space-y-6">
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Target Amount Analysis</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <CurrencyDollarIcon className="h-8 w-8 text-blue-600 mr-3" />
                  <div>
                    <p className="text-sm text-gray-600">Required {results.investmentType === 'SIP' ? 'Monthly' : 'One-time'} Investment</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(results.requiredInvestment || 0)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <ArrowTrendingUpIcon className="h-8 w-8 text-green-600 mr-3" />
                  <div>
                    <p className="text-sm text-gray-600">Target Amount</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(results.targetAmount || 0)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg shadow p-6">
                <div className="flex items-center">
                  <ChartBarIcon className="h-8 w-8 text-purple-600 mr-3" />
                  <div>
                    <p className="text-sm text-gray-600">Total Returns</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatCurrency(results.totalReturns || 0)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 p-4 bg-blue-50 rounded-lg">
              <h4 className="text-sm font-medium text-blue-900 mb-2">Investment Summary</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-blue-700">Investment Type:</span>
                  <span className="ml-2 font-medium">{results.investmentFrequency}</span>
                </div>
                <div>
                  <span className="text-blue-700">Time Period:</span>
                  <span className="ml-2 font-medium">{results.timePeriod} years</span>
                </div>
                <div>
                  <span className="text-blue-700">Expected Return:</span>
                  <span className="ml-2 font-medium">{results.expectedReturnRate}% per annum</span>
                </div>
                <div>
                  <span className="text-blue-700">Total Investment:</span>
                  <span className="ml-2 font-medium">{formatCurrency(results.totalInvestment || 0)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <CurrencyDollarIcon className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Total Investment</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(results.summary?.totalInvestment || 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <ArrowTrendingUpIcon className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Future Value</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(results.summary?.futureValue || 0)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <ChartBarIcon className="h-8 w-8 text-purple-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Total Returns</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(results.summary?.totalReturns || 0)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Growth Chart */}
        {results.yearlyBreakdown && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Investment Growth Over Time</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={results.yearlyBreakdown}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="year" />
                <YAxis tickFormatter={(value) => `₹${(value / 100000).toFixed(0)}L`} />
                <Tooltip 
                  formatter={(value) => formatCurrency(value)}
                  labelFormatter={(label) => `Year ${label}`}
                />
                <Area 
                  type="monotone" 
                  dataKey="totalInvestment" 
                  stackId="1"
                  stroke="#8884d8" 
                  fill="#8884d8" 
                  name="Invested Amount"
                />
                <Area 
                  type="monotone" 
                  dataKey="futureValue" 
                  stackId="2"
                  stroke="#82ca9d" 
                  fill="#82ca9d" 
                  name="Future Value"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Inflation Adjusted Returns */}
        {results.summary?.inflationAdjustedValue && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Inflation Impact Analysis</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-sm text-gray-600">Nominal Future Value</p>
                <p className="text-xl font-bold text-gray-900">
                  {formatCurrency(results.summary?.futureValue || 0)}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Real Value (After Inflation)</p>
                <p className="text-xl font-bold text-orange-600">
                  {formatCurrency(results.summary?.inflationAdjustedValue || 0)}
                </p>
              </div>
            </div>
            <div className="mt-4 p-4 bg-orange-50 rounded-lg">
              <p className="text-sm text-orange-800">
                Inflation reduces your purchasing power by {formatCurrency(
                  (results.summary?.futureValue || 0) - (results.summary?.inflationAdjustedValue || 0)
                )} over {formData.timePeriod} years.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">SIP Calculator</h1>
        <p className="text-gray-600">Calculate your investment returns and plan your financial goals</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            {[
              { id: 'sip', name: 'SIP Calculator', icon: CalculatorIcon },
              { id: 'lumpsum', name: 'Lumpsum Calculator', icon: CurrencyDollarIcon },
              { id: 'target', name: 'Target Amount', icon: ArrowTrendingUpIcon },
              { id: 'compare', name: 'Compare Scenarios', icon: ChartBarIcon }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center py-4 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="h-5 w-5 mr-2" />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Form */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                {activeTab === 'sip' && 'SIP Details'}
                {activeTab === 'lumpsum' && 'Lumpsum Details'}
                {activeTab === 'target' && 'Goal Details'}
                {activeTab === 'compare' && 'Scenario Details'}
              </h3>
              
              {activeTab === 'sip' && getSIPForm()}
              {activeTab === 'lumpsum' && getLumpsumForm()}
              {activeTab === 'target' && getTargetForm()}
              {activeTab === 'compare' && getCompareForm()}

              <button
                onClick={handleCalculate}
                disabled={loading}
                className="w-full mt-6 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
              >
                {loading ? 'Calculating...' : 'Calculate Returns'}
              </button>
            </div>

            {/* Results */}
            <div>
              {results ? (
                renderResults()
              ) : (
                <div className="flex items-center justify-center h-full min-h-[400px] bg-gray-50 rounded-lg">
                  <div className="text-center">
                    <CalculatorIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">Enter your investment details and click calculate to see results</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SIPCalculator;
