import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  MagnifyingGlassIcon,
  FunnelIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  StarIcon,
  BuildingLibraryIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import { fundAPI, formatCurrency, formatPercentage, getRiskColor, getReturnColor } from '../services/api';

const FundList = () => {
  const [funds, setFunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    riskLevel: '',
    sortBy: 'compositeScore',
    sortOrder: 'desc'
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalFunds: 0
  });

  useEffect(() => {
    loadFunds();
  }, [filters, pagination.currentPage]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm) {
        searchFunds();
      } else {
        loadFunds();
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const loadFunds = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.currentPage,
        limit: 12,
        ...filters
      };
      
      const response = await fundAPI.getFunds(params);
      setFunds(response.data.funds);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Error loading funds:', error);
    } finally {
      setLoading(false);
    }
  };

  const searchFunds = async () => {
    if (!searchTerm.trim()) {
      loadFunds();
      return;
    }

    try {
      setLoading(true);
      const response = await fundAPI.searchFunds(searchTerm);
      setFunds(response.data);
      setPagination({
        currentPage: 1,
        totalPages: 1,
        totalFunds: response.data.length
      });
    } catch (error) {
      console.error('Error searching funds:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  const handleSort = (field) => {
    const newOrder = filters.sortBy === field && filters.sortOrder === 'desc' ? 'asc' : 'desc';
    handleFilterChange('sortBy', field);
    handleFilterChange('sortOrder', newOrder);
  };

  const getSortIcon = (field) => {
    if (filters.sortBy !== field) return null;
    return filters.sortOrder === 'desc' ? 
      <ArrowDownIcon className="h-4 w-4" /> : 
      <ArrowUpIcon className="h-4 w-4" />;
  };

  if (loading && funds.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Mutual Funds</h1>
        <p className="text-gray-600">Explore and analyze mutual funds</p>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="md:col-span-2">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search funds by name or fund house..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Categories</option>
              <option value="Equity">Equity</option>
              <option value="Debt">Debt</option>
              <option value="Hybrid">Hybrid</option>
              <option value="ELSS">ELSS</option>
              <option value="Liquid">Liquid</option>
              <option value="Index">Index</option>
            </select>
          </div>

          {/* Risk Level Filter */}
          <div>
            <select
              value={filters.riskLevel}
              onChange={(e) => handleFilterChange('riskLevel', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Risk Levels</option>
              <option value="Low">Low Risk</option>
              <option value="Medium">Medium Risk</option>
              <option value="High">High Risk</option>
            </select>
          </div>
        </div>
      </div>

      {/* Results Summary */}
      <div className="mb-6 flex justify-between items-center">
        <p className="text-gray-600">
          Showing {funds.length} of {pagination.totalFunds} funds
        </p>
        <div className="flex space-x-2">
          <button
            onClick={() => handleSort('compositeScore')}
            className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm flex items-center space-x-1"
          >
            <span>Score</span>
            {getSortIcon('compositeScore')}
          </button>
          <button
            onClick={() => handleSort('returns.fiveYear')}
            className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm flex items-center space-x-1"
          >
            <span>Returns</span>
            {getSortIcon('returns.fiveYear')}
          </button>
          <button
            onClick={() => handleSort('expenseRatio')}
            className="px-3 py-1 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm flex items-center space-x-1"
          >
            <span>Expense</span>
            {getSortIcon('expenseRatio')}
          </button>
        </div>
      </div>

      {/* Funds Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {funds.map((fund) => (
          <Link
            key={fund._id}
            to={`/funds/${fund._id}`}
            className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow duration-200 p-6"
          >
            {/* Fund Header */}
            <div className="mb-4">
              <div className="flex justify-between items-start mb-2">
                <h3 className="text-lg font-semibold text-gray-900 line-clamp-2">
                  {fund.fundName}
                </h3>
                <div className={`px-2 py-1 rounded-full text-xs font-medium ${getRiskColor(fund.riskLevel)}`}>
                  {fund.riskLevel}
                </div>
              </div>
              <p className="text-sm text-gray-600">{fund.fundHouse}</p>
              <p className="text-sm text-gray-500">{fund.category}</p>
            </div>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <p className="text-xs text-gray-500">5Y Returns</p>
                <p className={`text-lg font-semibold ${getReturnColor(fund.returns?.fiveYear)}`}>
                  {formatPercentage(fund.returns?.fiveYear)}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Expense Ratio</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatPercentage(fund.expenseRatio)}
                </p>
              </div>
            </div>

            {/* Additional Metrics */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="text-center">
                <p className="text-xs text-gray-500">Sharpe</p>
                <p className="text-sm font-medium text-gray-900">
                  {fund.riskMetrics?.sharpeRatio?.toFixed(2) || 'N/A'}
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500">Beta</p>
                <p className="text-sm font-medium text-gray-900">
                  {fund.riskMetrics?.beta?.toFixed(2) || 'N/A'}
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs text-gray-500">AUM</p>
                <p className="text-sm font-medium text-gray-900">
                  {fund.aum ? `${(fund.aum / 10000000000).toFixed(0)}K Cr` : 'N/A'}
                </p>
              </div>
            </div>

            {/* Composite Score */}
            <div className="border-t pt-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Composite Score</span>
                <div className="flex items-center space-x-1">
                  <StarIcon className="h-4 w-4 text-yellow-500" />
                  <span className="text-sm font-semibold text-gray-900">
                    {fund.compositeScore?.toFixed(2) || 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Empty State */}
      {!loading && funds.length === 0 && (
        <div className="text-center py-12">
          <BuildingLibraryIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No funds found</h3>
          <p className="text-gray-500">Try adjusting your filters or search terms</p>
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="mt-8 flex justify-center">
          <div className="flex space-x-2">
            <button
              onClick={() => setPagination(prev => ({ ...prev, currentPage: Math.max(1, prev.currentPage - 1) }))}
              disabled={pagination.currentPage === 1}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Previous
            </button>
            
            {[...Array(Math.min(5, pagination.totalPages))].map((_, index) => {
              const page = index + 1;
              return (
                <button
                  key={page}
                  onClick={() => setPagination(prev => ({ ...prev, currentPage: page }))}
                  className={`px-4 py-2 rounded-lg ${
                    pagination.currentPage === page
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {page}
                </button>
              );
            })}
            
            <button
              onClick={() => setPagination(prev => ({ ...prev, currentPage: Math.min(pagination.totalPages, prev.currentPage + 1) }))}
              disabled={pagination.currentPage === pagination.totalPages}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FundList;
