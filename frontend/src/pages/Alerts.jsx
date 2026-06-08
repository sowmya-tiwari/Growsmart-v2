import { useState, useEffect } from 'react';
import { 
  BellIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XMarkIcon,
  FunnelIcon,
  ArrowPathIcon,
  EyeIcon,
  EyeSlashIcon
} from '@heroicons/react/24/outline';
import { alertAPI, formatCurrency, formatPercentage, getSeverityColor } from '../services/api';

const Alerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    unread: 0,
    critical: 0,
    actionRequired: 0
  });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    severity: '',
    alertType: '',
    isRead: false
  });
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalAlerts: 0
  });

  useEffect(() => {
    loadAlerts();
    loadSummary();
  }, [filters, pagination.currentPage]);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.currentPage,
        limit: 20,
        ...filters
      };
      
      const response = await alertAPI.getAlerts(params);
      setAlerts(response.data.alerts);
      setPagination(response.data.pagination);
    } catch (error) {
      console.error('Error loading alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSummary = async () => {
    try {
      const response = await alertAPI.getAlertSummary();
      console.log('Alert summary response:', response.data);
      
      // Handle the actual API response structure
      if (response.data && typeof response.data === 'object') {
        // The API returns {summary: Array(0), total: {...}}
        if (response.data.total && typeof response.data.total === 'object') {
          setSummary(response.data.total);
        }
        // Fallback if structure is different
        else if (response.data.total !== undefined) {
          setSummary({
            total: response.data.total,
            unread: 0,
            critical: 0,
            actionRequired: 0
          });
        }
        // Default fallback
        else {
          setSummary({
            total: 0,
            unread: 0,
            critical: 0,
            actionRequired: 0
          });
        }
      } else {
        // Fallback to default values
        setSummary({
          total: 0,
          unread: 0,
          critical: 0,
          actionRequired: 0
        });
      }
    } catch (error) {
      console.error('Error loading summary:', error);
      // Set default values on error
      setSummary({
        total: 0,
        unread: 0,
        critical: 0,
        actionRequired: 0
      });
    }
  };

  const markAsRead = async (alertId) => {
    try {
      await alertAPI.markAsRead(alertId);
      setAlerts(prev => prev.map(alert => 
        alert._id === alertId ? { ...alert, isRead: true } : alert
      ));
      loadSummary();
    } catch (error) {
      console.error('Error marking alert as read:', error);
    }
  };

  const markMultipleAsRead = async (alertIds) => {
    try {
      await alertAPI.markMultipleAsRead(alertIds);
      setAlerts(prev => prev.map(alert => 
        alertIds.includes(alert._id) ? { ...alert, isRead: true } : alert
      ));
      loadSummary();
    } catch (error) {
      console.error('Error marking alerts as read:', error);
    }
  };

  const deleteAlert = async (alertId) => {
    try {
      await alertAPI.deleteAlert(alertId);
      setAlerts(prev => prev.filter(alert => alert._id !== alertId));
      loadSummary();
    } catch (error) {
      console.error('Error deleting alert:', error);
    }
  };

  const generateAlerts = async (type = 'all') => {
    try {
      setLoading(true);
      await alertAPI.generateAlerts(type);
      loadAlerts();
      loadSummary();
    } catch (error) {
      console.error('Error generating alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setPagination(prev => ({ ...prev, currentPage: 1 }));
  };

  const markAllAsRead = () => {
    const unreadAlerts = alerts.filter(alert => !alert.isRead);
    if (unreadAlerts.length > 0) {
      markMultipleAsRead(unreadAlerts.map(alert => alert._id));
    }
  };

  const getAlertIcon = (alertType) => {
    switch (alertType) {
      case 'UNDERPERFORMING':
        return <ExclamationTriangleIcon className="h-5 w-5 text-orange-500" />;
      case 'HIGH_EXPENSE':
        return <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500" />;
      case 'BETTER_ALTERNATIVE':
        return <ExclamationTriangleIcon className="h-5 w-5 text-blue-500" />;
      case 'NAV_DECLINE':
        return <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />;
      default:
        return <BellIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Smart Alerts</h1>
        <p className="text-gray-600">Stay informed about fund performance and investment opportunities</p>
      </div>

      {/* Summary Cards */}
      {summary && Object.keys(summary).length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <BellIcon className="h-8 w-8 text-blue-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Total Alerts</p>
                <p className="text-2xl font-bold text-gray-900">{summary.total}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <EyeSlashIcon className="h-8 w-8 text-orange-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Unread</p>
                <p className="text-2xl font-bold text-gray-900">{summary.unread}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <ExclamationTriangleIcon className="h-8 w-8 text-red-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Critical</p>
                <p className="text-2xl font-bold text-gray-900">{summary.critical}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <CheckCircleIcon className="h-8 w-8 text-green-600 mr-3" />
              <div>
                <p className="text-sm text-gray-600">Action Required</p>
                <p className="text-2xl font-bold text-gray-900">{summary.actionRequired}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="bg-white rounded-lg shadow p-6 mb-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
          <div className="flex flex-col md:flex-row space-y-2 md:space-y-0 md:space-x-4">
            {/* Severity Filter */}
            <select
              value={filters.severity}
              onChange={(e) => handleFilterChange('severity', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            {/* Type Filter */}
            <select
              value={filters.alertType}
              onChange={(e) => handleFilterChange('alertType', e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">All Types</option>
              <option value="UNDERPERFORMING">Underperforming</option>
              <option value="HIGH_EXPENSE">High Expense</option>
              <option value="BETTER_ALTERNATIVE">Better Alternative</option>
              <option value="NAV_DECLINE">NAV Decline</option>
            </select>

            {/* Read Status */}
            <select
              value={filters.isRead.toString()}
              onChange={(e) => handleFilterChange('isRead', e.target.value === 'true')}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="false">Unread Only</option>
              <option value="true">Read Only</option>
              <option value="">All Alerts</option>
            </select>
          </div>

          <div className="flex space-x-2">
            <button
              onClick={markAllAsRead}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              Mark All Read
            </button>
            <button
              onClick={() => generateAlerts('all')}
              disabled={loading}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors duration-200"
            >
              <ArrowPathIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Alerts List */}
      <div className="bg-white rounded-lg shadow">
        {loading && alerts.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <div className="loading-spinner"></div>
          </div>
        ) : alerts.length === 0 ? (
          <div className="text-center py-12">
            <BellIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No alerts found</h3>
            <p className="text-gray-500 mb-4">No alerts match your current filters</p>
            <button
              onClick={() => generateAlerts('all')}
              className="bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors duration-200"
            >
              Generate Alerts
            </button>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {alerts.map((alert) => (
              <div
                key={alert._id}
                className={`p-6 hover:bg-gray-50 transition-colors duration-200 ${
                  !alert.isRead ? 'bg-blue-50' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1">
                    <div className="mt-1">
                      {getAlertIcon(alert.alertType)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {alert.title}
                        </h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getSeverityColor(alert.severity)}`}>
                          {alert.severity}
                        </span>
                        {!alert.isRead && (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                            New
                          </span>
                        )}
                      </div>
                      <p className="text-gray-600 mb-2">{alert.message}</p>
                      
                      {alert.suggestedAction && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-3">
                          <p className="text-sm text-yellow-800">
                            <strong>Suggested Action:</strong> {alert.suggestedAction}
                          </p>
                        </div>
                      )}

                      {alert.metadata && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          {alert.metadata.currentValue !== undefined && (
                            <div>
                              <p className="text-gray-500">Current Value</p>
                              <p className="font-medium text-gray-900">
                                {alert.alertType === 'HIGH_EXPENSE' 
                                  ? formatPercentage(alert.metadata.currentValue)
                                  : formatPercentage(alert.metadata.currentValue)
                                }
                              </p>
                            </div>
                          )}
                          {alert.metadata.benchmarkValue !== undefined && (
                            <div>
                              <p className="text-gray-500">Benchmark</p>
                              <p className="font-medium text-gray-900">
                                {formatPercentage(alert.metadata.benchmarkValue)}
                              </p>
                            </div>
                          )}
                          {alert.metadata.percentageDifference !== undefined && (
                            <div>
                              <p className="text-gray-500">Difference</p>
                              <p className={`font-medium ${alert.metadata.percentageDifference > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {formatPercentage(alert.metadata.percentageDifference)}
                              </p>
                            </div>
                          )}
                          <div>
                            <p className="text-gray-500">Date</p>
                            <p className="font-medium text-gray-900">
                              {new Date(alert.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      )}

                      {alert.alternativeFundId && (
                        <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                          <p className="text-sm text-green-800">
                            <strong>Alternative Fund Available:</strong> {alert.alternativeFundId?.fundName}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2 ml-4">
                    {!alert.isRead && (
                      <button
                        onClick={() => markAsRead(alert._id)}
                        className="text-blue-600 hover:text-blue-800"
                        title="Mark as read"
                      >
                        <EyeIcon className="h-5 w-5" />
                      </button>
                    )}
                    <button
                      onClick={() => deleteAlert(alert._id)}
                      className="text-red-600 hover:text-red-800"
                      title="Delete alert"
                    >
                      <XMarkIcon className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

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

export default Alerts;
