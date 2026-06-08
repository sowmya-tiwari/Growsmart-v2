import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { 
  MagnifyingGlassIcon,
  FunnelIcon,
  AdjustmentsHorizontalIcon,
  ArrowPathIcon,
  StarIcon,
  CurrencyDollarIcon,
  ChartBarIcon,
  BuildingOfficeIcon,
  ShieldCheckIcon,
  XMarkIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ClockIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  MinusIcon
} from '@heroicons/react/24/outline';
import WebsocketStatus from '../components/WebsocketStatus';
import { StarIcon as StarIconSolid } from '@heroicons/react/24/solid';
import useRealtime from '../hooks/useRealtime';
import { formatCurrency, formatPercentage } from '../services/api';

const EnhancedFundList = () => {
  // State management
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedRiskLevels, setSelectedRiskLevels] = useState([]);
  const [selectedFundHouses, setSelectedFundHouses] = useState([]);
  const [sortBy, setSortBy] = useState('returns.1y');
  const [sortOrder, setSortOrder] = useState('desc');
  const [loading, setLoading] = useState(true);
  const [funds, setFunds] = useState([]);
  const [categories, setCategories] = useState([]);
  const [fundHouses, setFundHouses] = useState([]);
  const [marketStats, setMarketStats] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [priceRange, setPriceRange] = useState({ min: '', max: '' });
  const [returnRange, setReturnRange] = useState({ min: '', max: '' });
  const [selectedRating, setSelectedRating] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalFunds, setTotalFunds] = useState(0);
  const [lastUpdated, setLastUpdated] = useState(null);

  // Available options
  const categoryOptions = [
    'Large Cap', 'Mid Cap', 'Small Cap', 'Multi Cap', 'Flexi Cap',
    'ELSS', 'Sectoral/Thematic', 'Hybrid', 'Debt', 'Index', 'ETF'
  ];
  
  const riskLevelOptions = ['Low', 'Medium', 'High'];
  const ratingOptions = [5, 4, 3, 2, 1];
  const sortOptions = [
    { value: 'returns.1y', label: '1 Year Returns' },
    { value: 'returns.3y', label: '3 Year Returns' },
    { value: 'returns.5y', label: '5 Year Returns' },
    { value: 'nav', label: 'NAV' },
    { value: 'name', label: 'Fund Name' },
    { value: 'aum', label: 'AUM' },
    { value: 'rating', label: 'Rating' },
    { value: 'expenseRatio', label: 'Expense Ratio' }
  ];

  // Load initial data
  useEffect(() => {
    loadInitialData();
  }, []);

  // Load funds when filters change
  useEffect(() => {
    if (currentPage === 1) {
      loadFunds();
    } else {
      setCurrentPage(1);
    }
  }, [searchTerm, selectedCategories, selectedRiskLevels, selectedFundHouses, 
      sortBy, sortOrder, priceRange, returnRange, selectedRating]);

  // Load funds when page changes
  useEffect(() => {
    if (currentPage > 1) {
      loadFunds();
    }
  }, [currentPage]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      
      console.log('🔄 Loading initial data...');
      
      // Load all data in parallel
      const [fundsResponse, categoriesResponse, fundHousesResponse, statsResponse] = await Promise.all([
        fetch('http://localhost:5001/api/mutual-funds?limit=50'),
        fetch('http://localhost:5001/api/mutual-funds/categories'),
        fetch('http://localhost:5001/api/mutual-funds/fund-houses'),
        fetch('http://localhost:5001/api/mutual-funds/market-stats')
      ]);

      console.log('📊 API Response Status:');
      console.log('Funds:', fundsResponse.status);
      console.log('Categories:', categoriesResponse.status);
      console.log('Fund Houses:', fundHousesResponse.status);
      console.log('Stats:', statsResponse.status);

      const [fundsData, categoriesData, fundHousesData, statsData] = await Promise.all([
        fundsResponse.json(),
        categoriesResponse.json(),
        fundHousesResponse.json(),
        statsResponse.json()
      ]);

      console.log('📊 API Response Data:');
      console.log('Funds success:', fundsData.success);
      console.log('Categories success:', categoriesData.success);
      console.log('Fund Houses success:', fundHousesData.success);
      console.log('Stats success:', statsData.success);

      if (fundsData.success) {
        setFunds(fundsData.funds);
        setTotalPages(fundsData.pagination.totalPages);
        setTotalFunds(fundsData.pagination.totalFunds);
        setLastUpdated(fundsData.lastUpdated);
        console.log(`✅ Loaded ${fundsData.funds.length} funds`);
      } else {
        console.error('❌ Funds API failed:', fundsData.error);
      }

      if (categoriesData.success) {
        setCategories(categoriesData.categories);
        console.log(`✅ Loaded ${categoriesData.categories.length} categories`);
      } else {
        console.error('❌ Categories API failed:', categoriesData.error);
      }

      if (fundHousesData.success) {
        setFundHouses(fundHousesData.fundHouses);
        console.log(`✅ Loaded ${fundHousesData.fundHouses.length} fund houses`);
      } else {
        console.error('❌ Fund Houses API failed:', fundHousesData.error);
      }

      if (statsData.success) {
        setMarketStats(statsData.stats);
        console.log('✅ Loaded market stats');
      } else {
        console.error('❌ Stats API failed:', statsData.error);
      }

    } catch (error) {
      console.error('❌ Error loading initial data:', error);
      // Removed sample data fallback to ensure app is truly real-time driven
      setFunds([]);
    } finally {
      setLoading(false);
    }
  };

  const loadFunds = useCallback(async () => {
    try {
      setLoading(true);

      console.log('🔄 Loading funds with filters...');

      // Build query parameters
      const params = new URLSearchParams({
        page: currentPage,
        limit: 20,
        sortBy,
        sortOrder
      });

      // Add filters
      if (searchTerm) params.append('search', searchTerm);
      if (selectedCategories.length > 0) params.append('categories', selectedCategories.join(','));
      if (selectedRiskLevels.length > 0) params.append('riskLevel', selectedRiskLevels.join(','));
      if (selectedFundHouses.length > 0) params.append('fundHouse', selectedFundHouses.join(','));
      if (priceRange.min) params.append('minNav', priceRange.min);
      if (priceRange.max) params.append('maxNav', priceRange.max);
      if (returnRange.min) params.append('minReturn', returnRange.min);
      if (returnRange.max) params.append('maxReturn', returnRange.max);
      if (selectedRating) params.append('rating', selectedRating);

      const apiUrl = `http://localhost:5001/api/mutual-funds?${params}`;
      console.log('📊 Fetching from:', apiUrl);

      const response = await fetch(apiUrl);
      const data = await response.json();

      console.log('📊 Funds API Response:', data);

      if (data.success) {
        setFunds(data.funds);
        setTotalPages(data.pagination.totalPages);
        setTotalFunds(data.pagination.totalFunds);
        setLastUpdated(data.lastUpdated);
        console.log(`✅ Loaded ${data.funds.length} funds`);
      } else {
        console.error('❌ Funds API failed:', data.error);
      }

    } catch (error) {
      console.error('❌ Error loading funds:', error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, searchTerm, selectedCategories, selectedRiskLevels, selectedFundHouses, 
      sortBy, sortOrder, priceRange, returnRange, selectedRating]);

  const handleCategoryToggle = (category) => {
    setSelectedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const handleRiskLevelToggle = (riskLevel) => {
    setSelectedRiskLevels(prev => 
      prev.includes(riskLevel) 
        ? prev.filter(r => r !== riskLevel)
        : [...prev, riskLevel]
    );
  };

  const handleFundHouseToggle = (fundHouse) => {
    setSelectedFundHouses(prev => 
      prev.includes(fundHouse) 
        ? prev.filter(f => f !== fundHouse)
        : [...prev, fundHouse]
    );
  };

  const clearAllFilters = () => {
    setSearchTerm('');
    setSelectedCategories([]);
    setSelectedRiskLevels([]);
    setSelectedFundHouses([]);
    setPriceRange({ min: '', max: '' });
    setReturnRange({ min: '', max: '' });
    setSelectedRating('');
    setCurrentPage(1);
  };

  const getChangeColor = (change) => {
    if (change > 0) return 'text-green-600';
    if (change < 0) return 'text-red-600';
    return 'text-gray-600';
  };

  const getChangeBgColor = (change) => {
    if (change > 0) return 'bg-green-100 text-green-800';
    if (change < 0) return 'bg-red-100 text-red-800';
    return 'bg-gray-100 text-gray-800';
  };

  const getRiskLevelColor = (riskLevel) => {
    switch (riskLevel) {
      case 'Low': return 'bg-green-100 text-green-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      case 'High': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCategoryColor = (category) => {
    const colors = {
      'Large Cap': 'bg-blue-100 text-blue-800',
      'Mid Cap': 'bg-purple-100 text-purple-800',
      'Small Cap': 'bg-orange-100 text-orange-800',
      'Multi Cap': 'bg-indigo-100 text-indigo-800',
      'Flexi Cap': 'bg-pink-100 text-pink-800',
      'ELSS': 'bg-green-100 text-green-800',
      'Sectoral/Thematic': 'bg-red-100 text-red-800',
      'Hybrid': 'bg-teal-100 text-teal-800',
      'Debt': 'bg-gray-100 text-gray-800',
      'Index': 'bg-cyan-100 text-cyan-800',
      'ETF': 'bg-lime-100 text-lime-800'
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  const renderStars = (rating) => {
    return (
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((star) => (
          <StarIcon
            key={star}
            className={`h-4 w-4 ${
              star <= rating ? 'text-yellow-400' : 'text-gray-300'
            }`}
          />
        ))}
      </div>
    );
  };

  const formatAUM = (aum) => {
    if (!aum) return 'N/A';
    if (aum >= 10000) return `₹${(aum / 10000).toFixed(1)}K Cr`;
    if (aum >= 1000) return `₹${(aum / 1000).toFixed(1)}K Cr`;
    return `₹${aum.toFixed(0)} Cr`;
  };

  const activeFiltersCount = selectedCategories.length + selectedRiskLevels.length + 
                            selectedFundHouses.length + (priceRange.min || priceRange.max ? 1 : 0) +
                            (returnRange.min || returnRange.max ? 1 : 0) + (selectedRating ? 1 : 0);

  return (
    <div className="min-h-screen bg-gray-50">
      <WebsocketStatus />
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Mutual Fund Explorer</h1>
                <p className="text-gray-600 mt-1">Discover and analyze mutual funds with advanced filtering</p>
              </div>
              <div className="flex items-center space-x-4">
                {lastUpdated && (
                  <div className="text-sm text-gray-500">
                    <ClockIcon className="h-4 w-4 inline mr-1" />
                    Updated: {new Date(lastUpdated).toLocaleTimeString()}
                  </div>
                )}
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`flex items-center px-4 py-2 rounded-lg border ${
                    showFilters 
                      ? 'bg-blue-50 border-blue-200 text-blue-700' 
                      : 'bg-white border-gray-300 text-gray-700'
                  }`}
                >
                  <AdjustmentsHorizontalIcon className="h-5 w-5 mr-2" />
                  Filters
                  {activeFiltersCount > 0 && (
                    <span className="ml-2 bg-blue-600 text-white text-xs rounded-full px-2 py-1">
                      {activeFiltersCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {/* Market Stats */}
            {marketStats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600">Total Funds</div>
                  <div className="text-2xl font-bold text-gray-900">{marketStats.totalFunds}</div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600">Categories</div>
                  <div className="text-2xl font-bold text-gray-900">{marketStats.totalCategories}</div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600">Avg 1Y Return</div>
                  <div className="text-2xl font-bold text-green-600">
                    {marketStats.avgReturn1y.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600">Total AUM</div>
                  <div className="text-2xl font-bold text-gray-900">{formatAUM(marketStats.totalAUM)}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="bg-white border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">Advanced Filters</h3>
              <div className="flex space-x-2">
                <button
                  onClick={clearAllFilters}
                  className="text-sm text-gray-600 hover:text-gray-900"
                >
                  Clear All
                </button>
                <button
                  onClick={() => setShowFilters(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XMarkIcon className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Search */}
              <div className="lg:col-span-3">
                <label className="block text-sm font-medium text-gray-700 mb-2">Search Funds</label>
                <div className="relative">
                  <MagnifyingGlassIcon className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by fund name, fund house..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Categories */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Categories</label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {categoryOptions.map((category) => (
                    <label key={category} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedCategories.includes(category)}
                        onChange={() => handleCategoryToggle(category)}
                        className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{category}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Risk Levels */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Risk Levels</label>
                <div className="space-y-2">
                  {riskLevelOptions.map((riskLevel) => (
                    <label key={riskLevel} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedRiskLevels.includes(riskLevel)}
                        onChange={() => handleRiskLevelToggle(riskLevel)}
                        className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{riskLevel} Risk</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Fund Houses */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Fund Houses</label>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {fundHouses.slice(0, 10).map((fundHouse) => (
                    <label key={fundHouse} className="flex items-center">
                      <input
                        type="checkbox"
                        checked={selectedFundHouses.includes(fundHouse)}
                        onChange={() => handleFundHouseToggle(fundHouse)}
                        className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{fundHouse}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">NAV Range</label>
                <div className="flex space-x-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={priceRange.min}
                    onChange={(e) => setPriceRange(prev => ({ ...prev, min: e.target.value }))}
                    className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={priceRange.max}
                    onChange={(e) => setPriceRange(prev => ({ ...prev, max: e.target.value }))}
                    className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Return Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">1Y Return Range (%)</label>
                <div className="flex space-x-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={returnRange.min}
                    onChange={(e) => setReturnRange(prev => ({ ...prev, min: e.target.value }))}
                    className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <input
                    type="number"
                    placeholder="Max"
                    value={returnRange.max}
                    onChange={(e) => setReturnRange(prev => ({ ...prev, max: e.target.value }))}
                    className="w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Rating */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Rating</label>
                <select
                  value={selectedRating}
                  onChange={(e) => setSelectedRating(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">All Ratings</option>
                  {ratingOptions.map((rating) => (
                    <option key={rating} value={rating}>{rating} Stars</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Results Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Results Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {totalFunds} Funds Found
            </h2>
            {activeFiltersCount > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                {activeFiltersCount} filter{activeFiltersCount > 1 ? 's' : ''} applied
              </p>
            )}
          </div>
          
          {/* Sort Options */}
          <div className="flex items-center space-x-4">
            <label className="text-sm text-gray-700">Sort by:</label>
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split('-');
                setSortBy(field);
                setSortOrder(order);
              }}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={`${option.value}-desc`}>
                  {option.label} (High to Low)
                </option>
              ))}
              {sortOptions.map((option) => (
                <option key={`${option.value}-asc`} value={`${option.value}-asc`}>
                  {option.label} (Low to High)
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <div className="loading-spinner mx-auto mb-4"></div>
            <p className="text-gray-600">Loading funds...</p>
          </div>
        ) : (
          <>
            {/* Funds Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {funds.map((fund) => (
                <div key={fund._id} className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow">
                  <div className="p-6">
                    {/* Fund Header */}
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">
                          <Link 
                            to={`/funds/${fund._id}`}
                            className="hover:text-blue-600 transition-colors"
                          >
                            {fund.name}
                          </Link>
                        </h3>
                        <p className="text-sm text-gray-600">{fund.fundHouse}</p>
                      </div>
                      {fund.rating && (
                        <div className="ml-4">
                          {renderStars(fund.rating)}
                        </div>
                      )}
                    </div>

                    {/* Category and Risk */}
                    <div className="flex space-x-2 mb-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getCategoryColor(fund.category)}`}>
                        {fund.category}
                      </span>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRiskLevelColor(fund.riskLevel)}`}>
                        {fund.riskLevel} Risk
                      </span>
                    </div>

                    {/* Key Metrics */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <div className="text-sm text-gray-600">NAV</div>
                        <div className="text-lg font-semibold text-gray-900">
                          {formatCurrency(fund.nav)}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">1Y Return</div>
                        <div className={`text-lg font-semibold ${getChangeColor(fund.returns?.['1y'])}`}>
                          {fund.returns?.['1y'] ? `${fund.returns['1y'].toFixed(1)}%` : 'N/A'}
                        </div>
                      </div>
                    </div>

                    {/* Additional Returns */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <div className="text-sm text-gray-600">3Y Return</div>
                        <div className="text-sm font-medium text-gray-900">
                          {fund.returns?.['3y'] ? `${fund.returns['3y'].toFixed(1)}%` : 'N/A'}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">5Y Return</div>
                        <div className="text-sm font-medium text-gray-900">
                          {fund.returns?.['5y'] ? `${fund.returns['5y'].toFixed(1)}%` : 'N/A'}
                        </div>
                      </div>
                    </div>

                    {/* AUM and Expense Ratio */}
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <div className="text-sm text-gray-600">AUM</div>
                        <div className="text-sm font-medium text-gray-900">
                          {fund.aum ? formatAUM(fund.aum) : 'N/A'}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-gray-600">Expense Ratio</div>
                        <div className="text-sm font-medium text-gray-900">
                          {fund.expenseRatio ? `${fund.expenseRatio.toFixed(2)}%` : 'N/A'}
                        </div>
                      </div>
                    </div>

                    {/* Tax Benefit */}
                    {fund.taxBenefit && (
                      <div className="mb-4">
                        <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">
                          <StarIcon className="h-3 w-3 mr-1" />
                          Tax Benefit (80C)
                        </span>
                      </div>
                    )}

                    {/* Action Button */}
                    <div className="flex justify-between items-center">
                      <Link
                        to={`/funds/${fund._id}`}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        View Details →
                      </Link>
                      {fund.changePercent !== undefined && (
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getChangeBgColor(fund.changePercent)}`}>
                          {fund.changePercent >= 0 ? '+' : ''}{fund.changePercent.toFixed(2)}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* No Results */}
            {funds.length === 0 && (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <div className="text-gray-500">
                  <MagnifyingGlassIcon className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No funds found</h3>
                  <p className="text-gray-600">Try adjusting your filters or search terms</p>
                </div>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center mt-8">
                <div className="flex space-x-2">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  
                  <span className="px-4 py-2 text-gray-700">
                    Page {currentPage} of {totalPages}
                  </span>
                  
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default EnhancedFundList;
