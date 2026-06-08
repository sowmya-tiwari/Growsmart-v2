import { useState } from 'react';
import { 
  ChartBarIcon, 
  CalculatorIcon, 
  SparklesIcon,
  ArrowTrendingUpIcon,
  InformationCircleIcon,
  ArrowPathIcon
} from '@heroicons/react/24/outline';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { portfolioAPI, formatCurrency, formatPercentage } from '../services/api';

const PortfolioOptimizer = () => {
  const [activeTab, setActiveTab] = useState('optimize');
  const [loading, setLoading] = useState(false);
  const [optimizationData, setOptimizationData] = useState(null);
  const [userPortfolios, setUserPortfolios] = useState([]);
  const [formData, setFormData] = useState({
    riskTolerance: '',
    investmentAmount: 100000,
    timeHorizon: '',
    financialGoal: ''
  });

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleOptimize = async () => {
    if (!formData.riskTolerance || !formData.investmentAmount || !formData.timeHorizon) {
      alert('Please fill in all required fields');
      return;
    }

    try {
      setLoading(true);
      const response = await portfolioAPI.optimizePortfolio(formData);
      
      console.log('Portfolio optimization response:', response);
      
      // Handle different response structures
      const data = response.data || response;
      
      if (data.success || data.portfolio) {
        setOptimizationData(data);
        setActiveTab('results');
      } else {
        alert(data.error || 'Failed to optimize portfolio');
      }
    } catch (error) {
      console.error('Error optimizing portfolio:', error);
      alert(error.response?.data?.error || 'Failed to optimize portfolio. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const renderOptimizationForm = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Risk Tolerance *
          </label>
          <select
            value={formData.riskTolerance}
            onChange={(e) => handleInputChange('riskTolerance', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select Risk Tolerance</option>
            <option value="Low">Low - Conservative</option>
            <option value="Medium">Medium - Balanced</option>
            <option value="High">High - Aggressive</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Investment Amount (₹) *
          </label>
          <input
            type="number"
            value={formData.investmentAmount}
            onChange={(e) => handleInputChange('investmentAmount', parseFloat(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="100000"
            min="1000"
            step="1000"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Time Horizon *
          </label>
          <select
            value={formData.timeHorizon}
            onChange={(e) => handleInputChange('timeHorizon', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select Time Horizon</option>
            <option value="Short">Short Term (1-3 years)</option>
            <option value="Medium">Medium Term (3-7 years)</option>
            <option value="Long">Long Term (7+ years)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Financial Goal
          </label>
          <select
            value={formData.financialGoal}
            onChange={(e) => handleInputChange('financialGoal', e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select Goal</option>
            <option value="Retirement">Retirement Planning</option>
            <option value="Wealth Creation">Wealth Creation</option>
            <option value="Children Education">Children Education</option>
            <option value="Home Purchase">Home Purchase</option>
            <option value="Tax Saving">Tax Saving</option>
          </select>
        </div>
      </div>

      <button
        onClick={handleOptimize}
        disabled={loading}
        className="w-full mt-6 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
      >
        {loading ? 'Optimizing...' : 'Optimize Portfolio'}
      </button>
    </div>
  );

  const renderResults = () => {
    if (!optimizationData) return null;

    const { portfolio, metrics, assumptions } = optimizationData;

    // Prepare data for charts
    const pieData = portfolio.map((p, index) => ({
      name: p.fund.fundName.split(' ')[0],
      value: p.allocation.percentage,
      fill: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'][index]
    }));

    const categoryData = Object.entries(metrics.categoryAllocation || {}).map(([category, percentage]) => ({
      name: category,
      value: percentage
    }));

    return (
      <div className="space-y-6">
        {/* Portfolio Summary */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Optimized Portfolio</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-blue-900 mb-2">Expected Annual Return</h4>
              <p className="text-2xl font-bold text-blue-600">
                {formatPercentage(metrics.expectedAnnualReturn)}
              </p>
            </div>

            <div className="bg-green-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-green-900 mb-2">Risk-Adjusted Return</h4>
              <p className="text-2xl font-bold text-green-600">
                {formatPercentage(metrics.riskAdjustedReturn)}
              </p>
            </div>

            <div className="bg-purple-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-purple-900 mb-2">Sharpe Ratio</h4>
              <p className="text-2xl font-bold text-purple-600">
                {metrics.sharpeRatio?.toFixed(2) || 'N/A'}
              </p>
            </div>

            <div className="bg-orange-50 rounded-lg p-4">
              <h4 className="text-sm font-medium text-orange-900 mb-2">Diversification Score</h4>
              <p className="text-2xl font-bold text-orange-600">
                {(metrics.diversificationScore * 100).toFixed(0)}%
              </p>
            </div>
          </div>
        </div>

        {/* Portfolio Allocation Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Fund Allocation</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${percent.toFixed(1)}%`}
                outerRadius={80}
                fill="#8884d8"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Category Allocation */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Category Allocation</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(value) => `${value}%`} />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Detailed Allocations */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Detailed Allocations</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-4">Fund Name</th>
                  <th className="text-left py-2 px-4">Category</th>
                  <th className="text-right py-2 px-4">Allocation</th>
                  <th className="text-right py-2 px-4">Amount</th>
                  <th className="text-right py-2 px-4">Expected Return</th>
                  <th className="text-right py-2 px-4">Expense Ratio</th>
                </tr>
              </thead>
              <tbody>
                {portfolio.map((p, index) => (
                  <tr key={index} className="border-b">
                    <td className="py-3 px-4">
                      <div>
                        <p className="font-medium text-gray-900">{p.fund.fundName}</p>
                        <p className="text-xs text-gray-500">{p.fund.fundHouse}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded-full text-xs ${
                        p.fund.category === 'Equity' ? 'bg-blue-100 text-blue-800' :
                        p.fund.category === 'Debt' ? 'bg-green-100 text-green-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {p.fund.category}
                      </span>
                    </td>
                    <td className="text-right py-3 px-4">
                      <p className="font-semibold">{p.allocation.percentage}%</p>
                      <p className="text-xs text-gray-500">{formatCurrency(p.allocation.amount)}</p>
                    </td>
                    <td className="text-right py-3 px-4">
                      <p className="font-semibold text-green-600">
                        {formatPercentage(p.fund.expectedReturn)}
                      </p>
                    </td>
                    <td className="text-right py-3 px-4">
                      <p className="font-semibold">{formatPercentage(p.fund.expenseRatio)}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Assumptions */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start">
            <InformationCircleIcon className="h-5 w-5 text-blue-600 mt-0.5 mr-2" />
            <div>
              <h4 className="text-sm font-medium text-blue-900 mb-2">Optimization Assumptions</h4>
              <ul className="text-xs text-blue-800 space-y-1">
                <li><strong>Risk Tolerance:</strong> {assumptions.riskTolerance}</li>
                <li><strong>Investment Amount:</strong> {formatCurrency(assumptions.investmentAmount)}</li>
                <li><strong>Time Horizon:</strong> {assumptions.timeHorizon}</li>
                <li><strong>Financial Goal:</strong> {assumptions.financialGoal}</li>
                <li><strong>Methodology:</strong> {assumptions.methodology}</li>
              </ul>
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
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Portfolio Optimizer</h1>
        <p className="text-gray-600">
          Use Modern Portfolio Theory to create an optimized investment portfolio based on your risk profile and financial goals
        </p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            {[
              { id: 'optimize', name: 'Optimize', icon: SparklesIcon },
              { id: 'results', name: 'Results', icon: ChartBarIcon }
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
          {activeTab === 'optimize' && renderOptimizationForm()}
          {activeTab === 'results' && renderResults()}
        </div>
      </div>
    </div>
  );
};

export default PortfolioOptimizer;
