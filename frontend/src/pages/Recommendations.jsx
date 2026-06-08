import { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  SparklesIcon,
  UserIcon,
  CurrencyDollarIcon,
  ClockIcon,
  ChartBarIcon,
  CheckCircleIcon,
  InformationCircleIcon,
  StarIcon
} from '@heroicons/react/24/outline';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { recommendationAPI, formatCurrency, formatPercentage, getRiskColor } from '../services/api';

const Recommendations = () => {
  const [activeStep, setActiveStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);
  const [userProfile, setUserProfile] = useState({
    riskTolerance: '',
    investmentHorizon: '',
    monthlyInvestment: 5000,
    financialGoal: '',
    age: '',
    annualIncome: ''
  });

  const riskOptions = [
    { value: 'Low', label: 'Low Risk - Conservative', description: 'Capital preservation is priority, expect 6-8% returns' },
    { value: 'Medium', label: 'Medium Risk - Balanced', description: 'Balanced approach, expect 8-12% returns' },
    { value: 'High', label: 'High Risk - Aggressive', description: 'High growth potential, expect 12-15%+ returns' }
  ];

  const horizonOptions = [
    { value: 'Short', label: 'Short Term (1-3 years)', description: 'Suitable for near-term goals' },
    { value: 'Medium', label: 'Medium Term (3-7 years)', description: 'Balanced growth and stability' },
    { value: 'Long', label: 'Long Term (7+ years)', description: 'Maximum wealth creation potential' }
  ];

  const goalOptions = [
    'Retirement Planning',
    'Wealth Creation',
    'Children Education',
    'Emergency Fund',
    'Home Purchase',
    'Tax Saving',
    'Regular Income'
  ];

  const handleInputChange = (field, value) => {
    setUserProfile(prev => ({ ...prev, [field]: value }));
  };

  const generateRecommendations = async () => {
    try {
      setLoading(true);
      const response = await recommendationAPI.getRecommendations(userProfile);
      setRecommendations(response.data);
      setActiveStep(3);
    } catch (error) {
      console.error('Error generating recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <UserIcon className="h-16 w-16 text-blue-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Tell us about yourself</h2>
        <p className="text-gray-600">We'll personalize recommendations based on your profile</p>
      </div>

      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-4">
            What's your risk tolerance?
          </label>
          <div className="space-y-3">
            {riskOptions.map((option) => (
              <label key={option.value} className="flex items-start p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="riskTolerance"
                  value={option.value}
                  checked={userProfile.riskTolerance === option.value}
                  onChange={(e) => handleInputChange('riskTolerance', e.target.value)}
                  className="mt-1 mr-3"
                />
                <div>
                  <p className="font-medium text-gray-900">{option.label}</p>
                  <p className="text-sm text-gray-600">{option.description}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-4">
            What's your investment horizon?
          </label>
          <div className="space-y-3">
            {horizonOptions.map((option) => (
              <label key={option.value} className="flex items-start p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                <input
                  type="radio"
                  name="investmentHorizon"
                  value={option.value}
                  checked={userProfile.investmentHorizon === option.value}
                  onChange={(e) => handleInputChange('investmentHorizon', e.target.value)}
                  className="mt-1 mr-3"
                />
                <div>
                  <p className="font-medium text-gray-900">{option.label}</p>
                  <p className="text-sm text-gray-600">{option.description}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Monthly Investment Amount (₹)
          </label>
          <input
            type="number"
            value={userProfile.monthlyInvestment}
            onChange={(e) => handleInputChange('monthlyInvestment', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="5000"
            min="500"
            max="1000000"
            step="500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Financial Goal
          </label>
          <select
            value={userProfile.financialGoal}
            onChange={(e) => handleInputChange('financialGoal', e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select your goal</option>
            {goalOptions.map((goal) => (
              <option key={goal} value={goal}>{goal}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Age (Optional)
            </label>
            <input
              type="number"
              value={userProfile.age}
              onChange={(e) => handleInputChange('age', e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="30"
              min="18"
              max="100"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Annual Income (Optional)
            </label>
            <input
              type="number"
              value={userProfile.annualIncome}
              onChange={(e) => handleInputChange('annualIncome', e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="1200000"
              min="0"
              step="100000"
            />
          </div>
        </div>
      </div>

      <button
        onClick={() => setActiveStep(2)}
        disabled={!userProfile.riskTolerance || !userProfile.investmentHorizon || !userProfile.financialGoal}
        className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
      >
        Continue
      </button>
    </div>
  );

  const renderStep2 = () => (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <SparklesIcon className="h-16 w-16 text-purple-600 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Review Your Profile</h2>
        <p className="text-gray-600">Confirm your details before generating recommendations</p>
      </div>

      <div className="bg-gray-50 rounded-lg p-6 space-y-4">
        <div className="flex justify-between items-center py-2 border-b">
          <span className="text-gray-600">Risk Tolerance</span>
          <span className="font-medium text-gray-900">{userProfile.riskTolerance}</span>
        </div>
        <div className="flex justify-between items-center py-2 border-b">
          <span className="text-gray-600">Investment Horizon</span>
          <span className="font-medium text-gray-900">{userProfile.investmentHorizon}</span>
        </div>
        <div className="flex justify-between items-center py-2 border-b">
          <span className="text-gray-600">Monthly Investment</span>
          <span className="font-medium text-gray-900">{formatCurrency(userProfile.monthlyInvestment)}</span>
        </div>
        <div className="flex justify-between items-center py-2 border-b">
          <span className="text-gray-600">Financial Goal</span>
          <span className="font-medium text-gray-900">{userProfile.financialGoal}</span>
        </div>
        {userProfile.age && (
          <div className="flex justify-between items-center py-2 border-b">
            <span className="text-gray-600">Age</span>
            <span className="font-medium text-gray-900">{userProfile.age} years</span>
          </div>
        )}
        {userProfile.annualIncome && (
          <div className="flex justify-between items-center py-2">
            <span className="text-gray-600">Annual Income</span>
            <span className="font-medium text-gray-900">{formatCurrency(userProfile.annualIncome)}</span>
          </div>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start">
          <InformationCircleIcon className="h-5 w-5 text-blue-600 mt-0.5 mr-2" />
          <div>
            <h4 className="text-sm font-medium text-blue-900">What happens next?</h4>
            <p className="text-xs text-blue-700 mt-1">
              We'll analyze your profile and recommend the best mutual funds based on your risk tolerance, 
              investment horizon, and financial goals using our AI-powered algorithm.
            </p>
          </div>
        </div>
      </div>

      <div className="flex space-x-4">
        <button
          onClick={() => setActiveStep(1)}
          className="flex-1 bg-gray-200 text-gray-800 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors duration-200"
        >
          Back
        </button>
        <button
          onClick={generateRecommendations}
          disabled={loading}
          className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
        >
          {loading ? 'Generating...' : 'Generate Recommendations'}
        </button>
      </div>
    </div>
  );

  const renderStep3 = () => {
    if (!recommendations) return null;

    const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

    return (
      <div className="space-y-6">
        <div className="text-center mb-8">
          <CheckCircleIcon className="h-16 w-16 text-green-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Your Personalized Recommendations</h2>
          <p className="text-gray-600">AI-powered fund suggestions based on your profile</p>
        </div>

        {/* Portfolio Allocation */}
        {recommendations.portfolioAllocation && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Suggested Portfolio Allocation</h3>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={recommendations.portfolioAllocation}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.percentage}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="percentage"
                    >
                      {recommendations.portfolioAllocation.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => `${value}%`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3">
                {recommendations.portfolioAllocation.map((allocation, index) => {
                  const fund = recommendations.recommendations.find(f => f._id === allocation.fundId);
                  return (
                    <div key={allocation.fundId} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-4 h-4 rounded-full"
                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                        />
                        <div>
                          <p className="font-medium text-gray-900">{fund?.fundName || fund?.name}</p>
                          <p className="text-xs text-gray-500">{fund?.category}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-gray-900">{allocation.percentage}%</p>
                        <p className="text-xs text-gray-500">{formatCurrency(allocation.amount)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Top Recommendations */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Top Recommended Funds</h3>
          <div className="space-y-4">
            {recommendations.recommendations.slice(0, 5).map((fund, index) => (
              <div key={fund._id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center space-x-3">
                    <div className="bg-blue-100 text-blue-600 rounded-full w-8 h-8 flex items-center justify-center font-semibold">
                      {index + 1}
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">{fund.fundName || fund.name}</h4>
                      <p className="text-sm text-gray-600">{fund.fundHouse} • {fund.category}</p>
                    </div>
                  </div>
                  <div className={`px-2 py-1 rounded-full text-xs font-medium ${getRiskColor(fund.riskLevel)}`}>
                    {fund.riskLevel}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4 mb-3">
                  <div>
                    <p className="text-xs text-gray-500">5Y Returns</p>
                    <p className="font-semibold text-green-600">
                      {formatPercentage(fund.normalizedReturns?.fiveYear || fund.returns?.['5y'] || fund.returns?.['5Y'] || fund.returns?.fiveYear)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Expense Ratio</p>
                    <p className="font-semibold text-gray-900">{formatPercentage(fund.expenseRatio || fund.expense)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Sharpe Ratio</p>
                    <p className="font-semibold text-gray-900">
                      {fund.normalizedRisk?.sharpeRatio?.toFixed(2) || fund.sharpeRatio?.toFixed(2) || fund.riskMetrics?.sharpeRatio?.toFixed(2) || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Score</p>
                    <p className="font-semibold text-blue-600">{fund.recommendationScore?.toFixed(2) || 'N/A'}</p>
                  </div>
                </div>

                {/* Reasons */}
                {recommendations.explanations && (
                  <div className="bg-blue-50 rounded-lg p-3">
                    <p className="text-sm font-medium text-blue-900 mb-2">Why this fund?</p>
                    <ul className="text-xs text-blue-800 space-y-1">
                      {recommendations.explanations[index]?.reasons?.map((reason, i) => (
                        <li key={i} className="flex items-start">
                          <StarIcon className="h-3 w-3 text-blue-600 mr-1 mt-0.5 flex-shrink-0" />
                          {reason}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-3 flex justify-end">
                  <Link
                    to={`/funds/${fund._id}`}
                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                  >
                    View Details →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-4">
          <button
            onClick={() => setActiveStep(1)}
            className="flex-1 bg-gray-200 text-gray-800 py-3 px-4 rounded-lg hover:bg-gray-300 transition-colors duration-200"
          >
            Start Over
          </button>
          <Link
            to="/sip-calculator"
            className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 text-center transition-colors duration-200"
          >
            Calculate Returns
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Smart Recommendations</h1>
        <p className="text-gray-600">Get personalized mutual fund recommendations powered by AI</p>
      </div>

      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              activeStep >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              1
            </div>
            <span className="ml-2 text-sm font-medium text-gray-900">Profile</span>
          </div>
          <div className="flex-1 h-1 bg-gray-200 mx-4">
            <div 
              className={`h-1 bg-blue-600 transition-all duration-300 ${
                activeStep >= 2 ? 'w-full' : 'w-0'
              }`}
            />
          </div>
          <div className="flex items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              activeStep >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              2
            </div>
            <span className="ml-2 text-sm font-medium text-gray-900">Review</span>
          </div>
          <div className="flex-1 h-1 bg-gray-200 mx-4">
            <div 
              className={`h-1 bg-blue-600 transition-all duration-300 ${
                activeStep >= 3 ? 'w-full' : 'w-0'
              }`}
            />
          </div>
          <div className="flex items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              activeStep >= 3 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              3
            </div>
            <span className="ml-2 text-sm font-medium text-gray-900">Results</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6">
          {activeStep === 1 && renderStep1()}
          {activeStep === 2 && renderStep2()}
          {activeStep === 3 && renderStep3()}
        </div>
      </div>
    </div>
  );
};

export default Recommendations;
