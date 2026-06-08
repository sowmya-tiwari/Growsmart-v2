import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MagnifyingGlassIcon, FunnelIcon, ArrowPathIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import { amfiAPI } from '../services/api';
import EnhancedLoadingSpinner from '../components/EnhancedLoadingSpinner';

const AMFIFunds = () => {
  const [funds, setFunds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedFundHouse, setSelectedFundHouse] = useState('');
  const [categories, setCategories] = useState([]);
  const [fundHouses, setFundHouses] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalFunds: 0,
    hasNextPage: false,
    hasPrevPage: false
  });

  // Load categories and fund houses
  useEffect(() => {
    const loadMetadata = async () => {
      try {
        const [categoriesResponse, fundHousesResponse, statsResponse] = await Promise.all([
          amfiAPI.getAMFICategories(),
          amfiAPI.getAMFIFundHouses(),
          amfiAPI.getAMFIStats()
        ]);

        setCategories(categoriesResponse.data.categories || []);
        setFundHouses(fundHousesResponse.data.fundHouses || []);
        setStats(statsResponse.data.stats);
      } catch (error) {
        console.error('Error loading metadata:', error);
      }
    };

    loadMetadata();
  }, []);

  // Load funds with filters
  const loadFunds = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 20,
        ...(searchTerm && { q: searchTerm }),
        ...(selectedCategory && { category: selectedCategory }),
        ...(selectedFundHouse && { fundHouse: selectedFundHouse })
      };

      const response = await amfiAPI.getAMFIFunds(params);
      setFunds(response.data.funds || []);
      setPagination(response.data.pagination || {});
    } catch (error) {
      console.error('Error loading AMFI funds:', error);
      setFunds([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm, selectedCategory, selectedFundHouse]);

  // Initial load and search
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadFunds(1);
    }, 500); // Debounce search

    return () => clearTimeout(timeoutId);
  }, [loadFunds]);

  // Handle search
  const handleSearch = (e) => {
    setSearchTerm(e.target.value);
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  // Handle category filter
  const handleCategoryChange = (e) => {
    setSelectedCategory(e.target.value);
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  // Handle fund house filter
  const handleFundHouseChange = (e) => {
    setSelectedFundHouse(e.target.value);
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  // Clear filters
  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setSelectedFundHouse('');
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  // Handle pagination
  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, currentPage: newPage }));
    loadFunds(newPage);
  };

  // Refresh data
  const refreshData = () => {
    loadFunds(pagination.currentPage);
  };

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
              <h1 className="text-2xl font-bold text-gray-900">AMFI Mutual Funds</h1>
            </div>
            <div className="flex items-center space-x-4">
              {stats && (
                <div className="text-sm text-gray-600">
                  <span className="font-semibold">{stats.totalFunds.toLocaleString()}</span> funds
                </div>
              )}
              <button
                onClick={refreshData}
                disabled={loading}
                className="p-2 text-gray-500 hover:text-gray-700 disabled:opacity-50"
              >
                <ArrowPathIcon className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white p-4 rounded-lg border">
              <div className="text-sm text-gray-600">Total Funds</div>
              <div className="text-2xl font-bold text-gray-900">
                {stats.totalFunds.toLocaleString()}
              </div>
            </div>
            <div className="bg-white p-4 rounded-lg border">
              <div className="text-sm text-gray-600">Categories</div>
              <div className="text-2xl font-bold text-gray-900">
                {Object.keys(stats.categories || {}).length}
              </div>
            </div>
            <div className="bg-white p-4 rounded-lg border">
              <div className="text-sm text-gray-600">Fund Houses</div>
              <div className="text-2xl font-bold text-gray-900">
                {Object.keys(stats.fundHouses || {}).length}
              </div>
            </div>
            <div className="bg-white p-4 rounded-lg border">
              <div className="text-sm text-gray-600">NAV Range</div>
              <div className="text-lg font-bold text-gray-900">
                ₹{stats.navRange?.min?.toFixed(2)} - ₹{stats.navRange?.max?.toFixed(2)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="bg-white p-4 rounded-lg border">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search funds by name, fund house, or code..."
                  value={searchTerm}
                  onChange={handleSearch}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
            
            <div className="min-w-48">
              <select
                value={selectedCategory}
                onChange={handleCategoryChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">All Categories</option>
                {categories.map(category => (
                  <option key={category.name} value={category.name}>
                    {category.name} ({category.count})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={clearFilters}
              className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 flex items-center"
            >
              <FunnelIcon className="h-4 w-4 mr-2" />
              Clear Filters
            </button>
          </div>
        </div>

        {/* Fund House Filter Pills */}
        <div className="bg-white p-4 rounded-lg border mt-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-gray-700">Filter by Fund House</h3>
            <button
              onClick={() => setSelectedFundHouse('')}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              Clear All
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {fundHouses.map(house => (
              <button
                key={house.name}
                onClick={() => setSelectedFundHouse(selectedFundHouse === house.name ? '' : house.name)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  selectedFundHouse === house.name
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {house.name} ({house.count})
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <EnhancedLoadingSpinner size="large" message="Loading AMFI funds..." />
        </div>
      )}

      {/* Funds List */}
      {!loading && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-lg border">
            {funds.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-500 mb-4">
                  <MagnifyingGlassIcon className="h-12 w-12 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No funds found</h3>
                  <p className="text-sm text-gray-600">
                    {searchTerm || selectedCategory || selectedFundHouse
                      ? 'Try adjusting your filters or search terms'
                      : 'Unable to load AMFI funds. Please try refreshing the page.'}
                  </p>
                </div>
                {(searchTerm || selectedCategory || selectedFundHouse) && (
                  <button
                    onClick={clearFilters}
                    className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Scheme Code
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Fund Name
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Fund House
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Plan Type
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Option
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        NAV
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Risk
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {funds.map(fund => (
                      <tr key={fund._id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                          {fund._id}
                        </td>
                        <td className="px-4 py-3">
                          <div className="max-w-md">
                            <div className="text-sm font-medium text-gray-900 truncate">
                              {fund.name}
                            </div>
                            <div className="text-xs text-gray-500">
                              {fund.fundType || 'N/A'}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          <div className="max-w-xs truncate">
                            {fund.fundHouse || 'Unknown'}
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            fund.category === 'Equity' ? 'bg-blue-100 text-blue-800' :
                            fund.category === 'Debt' ? 'bg-green-100 text-green-800' :
                            fund.category === 'Hybrid' ? 'bg-purple-100 text-purple-800' :
                            fund.category === 'ELSS' ? 'bg-orange-100 text-orange-800' :
                            fund.category === 'Liquid' ? 'bg-cyan-100 text-cyan-800' :
                            fund.category === 'International' ? 'bg-indigo-100 text-indigo-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {fund.category || 'Other'}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          <span className={`px-2 py-1 text-xs rounded ${
                            fund.fundType === 'Direct' ? 'bg-green-50 text-green-700 border border-green-200' :
                            fund.fundType === 'Regular' ? 'bg-orange-50 text-orange-700 border border-orange-200' :
                            fund.fundType === 'Retail' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                            'bg-gray-50 text-gray-700 border border-gray-200'
                          }`}>
                            {fund.fundType || 'N/A'}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                          <span className={`px-2 py-1 text-xs rounded ${
                            fund.optionType === 'Growth' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                            fund.optionType === 'IDCW' ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                            fund.optionType === 'Bonus' ? 'bg-green-50 text-green-700 border border-green-200' :
                            'bg-gray-50 text-gray-700 border border-gray-200'
                          }`}>
                            {fund.optionType || 'N/A'}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-gray-900">
                          ₹{fund.nav ? fund.nav.toFixed(2) : '0.00'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                          {fund.navDate || 'N/A'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            fund.riskLevel === 'Low' ? 'bg-green-100 text-green-800' :
                            fund.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                            fund.riskLevel === 'High' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {fund.riskLevel || 'Medium'}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-sm">
                          <Link
                            to={`/fund/${fund._id}`}
                            className="text-blue-600 hover:text-blue-900 font-medium text-xs"
                          >
                            View Details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="px-6 py-4 border-t border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-700">
                    Showing {((pagination.currentPage - 1) * 20) + 1} to{' '}
                    {Math.min(pagination.currentPage * 20, pagination.totalFunds)} of{' '}
                    {pagination.totalFunds} results
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handlePageChange(pagination.currentPage - 1)}
                      disabled={!pagination.hasPrevPage}
                      className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <span className="px-3 py-1 text-sm text-gray-700">
                      Page {pagination.currentPage} of {pagination.totalPages}
                    </span>
                    <button
                      onClick={() => handlePageChange(pagination.currentPage + 1)}
                      disabled={!pagination.hasNextPage}
                      className="px-3 py-1 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AMFIFunds;
