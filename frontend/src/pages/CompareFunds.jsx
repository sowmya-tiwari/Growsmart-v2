import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftIcon, PlusIcon, XMarkIcon, ChartBarIcon, ArrowPathIcon, DocumentArrowDownIcon, ClipboardDocumentIcon } from '@heroicons/react/24/outline';
import EnhancedLoadingSpinner from '../components/EnhancedLoadingSpinner';
import enhancedAPI from '../services/enhancedApi';
import { exportToCSV, exportToJSON, generateComparisonSummary, copyToClipboard } from '../utils/exportUtils';

const CompareFunds = () => {
  const [selectedFunds, setSelectedFunds] = useState([]);
  const [allFunds, setAllFunds] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [lastDataUpdate, setLastDataUpdate] = useState(null);
  const [exportLoading, setExportLoading] = useState(false);

  // Export functions
  const handleExportCSV = () => {
    if (!comparison) return;
    setExportLoading(true);
    try {
      exportToCSV(comparison);
      console.log('✅ CSV exported successfully');
    } catch (error) {
      console.error('❌ CSV export failed:', error);
      alert('Failed to export CSV. Please try again.');
    } finally {
      setExportLoading(false);
    }
  };

  const handleExportJSON = () => {
    if (!comparison) return;
    setExportLoading(true);
    try {
      exportToJSON(comparison);
      console.log('✅ JSON exported successfully');
    } catch (error) {
      console.error('❌ JSON export failed:', error);
      alert('Failed to export JSON. Please try again.');
    } finally {
      setExportLoading(false);
    }
  };

  const handleCopySummary = async () => {
    if (!comparison) return;
    setExportLoading(true);
    try {
      const summary = generateComparisonSummary(comparison);
      const success = await copyToClipboard(summary);
      if (success) {
        console.log('✅ Summary copied to clipboard');
        alert('Comparison summary copied to clipboard!');
      } else {
        alert('Failed to copy summary to clipboard.');
      }
    } catch (error) {
      console.error('❌ Copy summary failed:', error);
      alert('Failed to copy summary. Please try again.');
    } finally {
      setExportLoading(false);
    }
  };

  useEffect(() => {
    loadFunds();
    
    // Set up automatic refresh every 30 seconds when comparison is active
    const interval = setInterval(() => {
      if (comparison && comparison.funds) {
        refreshComparisonData();
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [comparison]);

  const loadFunds = useCallback(async () => {
    setLoading(true);
    try {
      console.log('🔄 Loading all funds for comparison...');
      
      // Test database connection first
      const testResponse = await enhancedAPI.testDatabase();
      console.log('🔍 Database test:', testResponse.data);
      
      if (!testResponse.data.success || testResponse.data.totalFunds === 0) {
        console.error('❌ Database test failed or no funds found');
        setAllFunds([]);
        return;
      }
      
      // Use enhanced API with caching and retry logic
      const funds = await enhancedAPI.getFunds({ limit: 100, page: 1 });
      
      // Log sample fund data for debugging
      if (funds.data.funds.length > 0) {
        console.log('� Sample fund data:', funds.data.funds[0]);
        console.log('📊 Available fields:', Object.keys(funds.data.funds[0]));
      }
      
      setAllFunds(funds.data.funds || []);
    } catch (error) {
      console.error('Error loading funds:', error);
      setAllFunds([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const addToComparison = (fund) => {
    if (selectedFunds.length >= 5) {
      alert('You can compare maximum 5 funds at a time');
      return;
    }
    
    if (!selectedFunds.find(f => f._id === fund._id)) {
      setSelectedFunds([...selectedFunds, fund]);
    }
  };

  const removeFromComparison = (fundId) => {
    setSelectedFunds(selectedFunds.filter(f => f._id !== fundId));
  };

  const performComparison = async () => {
    if (selectedFunds.length < 2) {
      alert('Please select at least 2 funds to compare');
      return;
    }

    setLoading(true);
    try {
      const fundIds = selectedFunds.map(f => f._id);
      console.log('🔄 Comparing funds with real-time data:', fundIds);
      
      // Fetch fresh data from database for each selected fund using enhanced API
      const freshFundData = await Promise.all(
        fundIds.map(async (id) => {
          try {
            const response = await enhancedAPI.getFundById(id);
            return response.data;
          } catch (error) {
            console.error(`Error fetching fund ${id}:`, error);
            return null;
          }
        })
      );
      
      // Filter out any failed requests
      const validFunds = freshFundData.filter(fund => fund !== null);
      
      if (validFunds.length < 2) {
        alert('Unable to fetch complete data for comparison');
        return;
      }
      
      // Create comparison structure with fresh data
      const comparisonData = {
        funds: validFunds,
        comparisonDate: new Date(),
        dataFreshness: 'real-time'
      };
      
      console.log('✅ Real-time comparison data:', comparisonData);
      setComparison(comparisonData);
      
    } catch (error) {
      console.error('Error performing real-time comparison:', error);
      alert('Failed to fetch real-time data for comparison. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const refreshComparisonData = async () => {
    if (!comparison || !comparison.funds) return;
    
    setLoading(true);
    try {
      console.log('🔄 Refreshing comparison data with latest database values...');
      
      // Fetch fresh data for all funds in comparison using enhanced API
      const freshFundData = await Promise.all(
        comparison.funds.map(async (fund) => {
          try {
            const response = await enhancedAPI.getFundById(fund._id);
            return response.data;
          } catch (error) {
            console.error(`Error refreshing fund ${fund._id}:`, error);
            return fund; // Return original data if refresh fails
          }
        })
      );
      
      // Update comparison with fresh data
      const updatedComparison = {
        ...comparison,
        funds: freshFundData,
        comparisonDate: new Date(),
        dataFreshness: 'real-time-updated'
      };
      
      console.log('✅ Comparison data refreshed:', updatedComparison);
      setComparison(updatedComparison);
      setLastDataUpdate(new Date());
      
    } catch (error) {
      console.error('Error refreshing comparison data:', error);
      alert('Failed to refresh comparison data');
    } finally {
      setLoading(false);
    }
  };
    const filteredFunds = allFunds.filter(fund => {
    const searchTermLower = searchTerm.toLowerCase();
    return (
      fund.name?.toLowerCase().includes(searchTermLower) ||
      fund.fundHouse?.toLowerCase().includes(searchTermLower) ||
      fund.fund_manager?.toLowerCase().includes(searchTermLower) ||
      fund.category?.toLowerCase().includes(searchTermLower) ||
      fund.fund_type?.toLowerCase().includes(searchTermLower) ||
      fund.riskLevel?.toLowerCase().includes(searchTermLower) ||
      fund.risk_level?.toLowerCase().includes(searchTermLower)
    );
  });

  const formatPercentage = (value) => {
    return value ? `${parseFloat(value).toFixed(2)}%` : 'N/A';
  };

  const formatCurrency = (value) => {
    return value ? `₹${(value / 1000).toFixed(1)}K Cr` : 'N/A';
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
              <h1 className="text-2xl font-bold text-gray-900">Compare Mutual Funds</h1>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-500">
                {allFunds.length} funds available
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Selected Funds */}
        {selectedFunds.length > 0 && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">
              Selected Funds ({selectedFunds.length}/5)
            </h2>
            <div className="flex flex-wrap gap-2">
              {selectedFunds.map(fund => (
                <div key={fund._id} className="bg-blue-100 text-blue-800 px-3 py-2 rounded-lg flex items-center">
                  <span className="text-sm font-medium truncate max-w-xs">
                    {fund.name?.split(' ').slice(0, 2).join(' ')}
                  </span>
                  <button
                    onClick={() => removeFromComparison(fund._id)}
                    className="ml-2 text-blue-600 hover:text-blue-800"
                  >
                    <XMarkIcon className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
            {selectedFunds.length >= 2 && (
              <button
                onClick={performComparison}
                disabled={loading}
                className="mt-4 flex items-center px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Comparing...
                  </>
                ) : (
                  <>
                    <ChartBarIcon className="h-4 w-4 mr-2" />
                    Compare Funds
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {/* Loading State */}
        {loading && !comparison && (
          <div className="mb-8">
            <EnhancedLoadingSpinner size="large" message="Loading funds..." />
          </div>
        )}

        {/* Search and Fund List */}
        {!loading && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Available Funds</h2>
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search funds by name, fund house, or category..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredFunds.slice(0, 12).map(fund => (
                <div key={fund._id} className="bg-white p-4 rounded-lg border hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1">
                      <h3 className="font-semibold text-gray-900 text-sm leading-tight">
                        {fund.name || 'Unknown Fund'}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {fund.fundHouse || fund.fund_manager || 'Unknown Fund House'}
                      </p>
                    </div>
                    <span className="text-xs bg-gray-100 px-2 py-1 rounded flex-shrink-0 ml-2">
                      {fund.category || fund.fund_type || 'Unknown Category'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm text-gray-600 mb-3">
                    <span>NAV: ₹{fund.nav || fund.current_nav || 'N/A'}</span>
                    <span>1Y: {formatPercentage(fund.returns?.['1y'] || fund.returns?.['1Y'] || fund.returns_1y || fund.return_1_year)}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-gray-500 mb-3">
                    <span>AUM: {formatCurrency(fund.aum || fund.assets_under_management || fund.total_assets)}</span>
                    <span>Risk: {fund.riskLevel || fund.risk_level || fund.risk_category || 'N/A'}</span>
                  </div>
                  <div className="text-xs text-gray-400 mb-3">
                    <span>ID: {fund._id?.slice(-8) || 'N/A'}</span>
                  </div>
                  <button
                    onClick={() => addToComparison(fund)}
                    disabled={selectedFunds.find(f => f._id === fund._id) || selectedFunds.length >= 5}
                    className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    <PlusIcon className="h-4 w-4 mr-1" />
                    {selectedFunds.find(f => f._id === fund._id) ? 'Added' : 'Add to Compare'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Comparison Results */}
        {loading && (
          <div className="bg-white rounded-lg border p-6">
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
              <span className="text-gray-600">Comparing funds...</span>
            </div>
          </div>
        )}
        
        {comparison && comparison.funds && !loading && (
          <div className="bg-white rounded-lg border p-6">
            <div className="flex justify-between items-center mb-6">
              <div className="flex items-center space-x-3">
                <h2 className="text-xl font-bold text-gray-900">Comparison Results</h2>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm text-green-600 font-medium">Live Data</span>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <span className="text-sm text-gray-500">
                  Last updated: {new Date(comparison.comparisonDate).toLocaleString()}
                </span>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCopySummary}
                    disabled={exportLoading}
                    className="flex items-center px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Copy summary to clipboard"
                  >
                    <ClipboardDocumentIcon className="h-4 w-4 mr-2" />
                    Copy
                  </button>
                  <button
                    onClick={handleExportCSV}
                    disabled={exportLoading}
                    className="flex items-center px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Export as CSV"
                  >
                    <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
                    CSV
                  </button>
                  <button
                    onClick={handleExportJSON}
                    disabled={exportLoading}
                    className="flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    title="Export as JSON"
                  >
                    <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
                    JSON
                  </button>
                  <button
                    onClick={refreshComparisonData}
                    disabled={loading}
                    className="flex items-center px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Refreshing...
                      </>
                    ) : (
                      <>
                        <ArrowPathIcon className="h-4 w-4 mr-2" />
                        Refresh Data
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
            
            {/* Comparison Table */}
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Metric
                    </th>
                    {comparison.funds.map(fund => (
                      <th key={fund._id} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        <div className="max-w-xs truncate" title={fund.name || 'Unknown Fund'}>
                          {(fund.name || 'Unknown Fund').split(' ').slice(0, 3).join(' ')}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      Fund House
                    </td>
                    {comparison.funds.map(fund => (
                      <td key={fund._id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {fund.fundHouse || fund.fund_manager || 'N/A'}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      Category
                    </td>
                    {comparison.funds.map(fund => (
                      <td key={fund._id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {fund.category || fund.fund_type || 'N/A'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      Risk Level
                    </td>
                    {comparison.funds.map(fund => (
                      <td key={fund._id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <span className={`px-2 py-1 rounded text-xs ${
                          fund.riskLevel === 'High' ? 'bg-red-100 text-red-800' :
                          fund.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {fund.riskLevel}
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      NAV
                    </td>
                    {comparison.funds.map(fund => (
                      <td key={fund._id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        ₹{fund.nav || fund.current_nav || 'N/A'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      AUM
                    </td>
                    {comparison.funds.map(fund => (
                      <td key={fund._id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatCurrency(fund.aum || fund.assets_under_management || fund.total_assets)}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      1Y Returns
                    </td>
                    {comparison.funds.map(fund => (
                      <td key={fund._id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatPercentage(fund.returns?.['1y'] || fund.returns?.['1Y'])}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      3Y Returns
                    </td>
                    {comparison.funds.map(fund => (
                      <td key={fund._id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatPercentage(fund.returns?.['3y'] || fund.returns?.['3Y'])}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      5Y Returns
                    </td>
                    {comparison.funds.map(fund => (
                      <td key={fund._id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatPercentage(fund.returns?.['5y'] || fund.returns?.['5Y'])}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      Sharpe Ratio
                    </td>
                    {comparison.funds.map(fund => (
                      <td key={fund._id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {fund.sharpeRatio || 'N/A'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      Tax Benefit
                    </td>
                    {comparison.funds.map(fund => (
                      <td key={fund._id} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {fund.taxBenefit ? (
                          <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs">
                            80C Benefit
                          </span>
                        ) : (
                          'No'
                        )}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            
            <div className="mt-4 text-xs text-gray-500">
              Comparison Date: {new Date(comparison.comparisonDate).toLocaleString()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CompareFunds;
