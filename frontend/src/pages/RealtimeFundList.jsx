import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  WifiIcon,
  SignalSlashIcon,
  MagnifyingGlassIcon
} from '@heroicons/react/24/outline';

import useRealtime from '../hooks/useRealtime';
import { formatCurrency, formatPercentage } from '../services/api';

const RealtimeFundList = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedRisk, setSelectedRisk] = useState('All');
  const [sortBy, setSortBy] = useState('changePercent');
  const [sortOrder, setSortOrder] = useState('desc');
  const [loading, setLoading] = useState(true);

  const {
    isConnected,
    allFunds,
    fundUpdates,
    subscribeToFunds,
    loadAllFunds
  } = useRealtime();

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await loadAllFunds();
      subscribeToFunds();
      setLoading(false);
    };
    init();
  }, []);

  const categories = ['All', ...new Set(allFunds.map(f => f.category).filter(Boolean))];
  const riskLevels = ['All', 'Low', 'Medium', 'High'];

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const filteredFunds = allFunds
    .filter(fund => {
      return (
        (fund.fundName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          fund.fundHouse?.toLowerCase().includes(searchTerm.toLowerCase())) &&
        (selectedCategory === 'All' || fund.category === selectedCategory) &&
        (selectedRisk === 'All' || fund.riskLevel === selectedRisk)
      );
    })
    .sort((a, b) => {
      let aVal = a[sortBy] || 0;
      let bVal = b[sortBy] || 0;

      if (typeof aVal === 'string') {
        return sortOrder === 'asc'
          ? aVal.localeCompare(bVal)
          : bVal.localeCompare(aVal);
      }

      return sortOrder === 'asc' ? aVal - bVal : bVal - aVal;
    });

  const getChangeColor = (val) =>
    val > 0 ? 'text-green-600' : val < 0 ? 'text-red-600' : 'text-gray-600';

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Live Fund Market</h1>

        <div className="flex items-center mt-2">
          {isConnected ? (
            <div className="flex items-center text-green-600">
              <WifiIcon className="h-4 w-4 mr-1" />
              Live ({allFunds.length})
            </div>
          ) : (
            <div className="flex items-center text-gray-400">
              <SignalSlashIcon className="h-4 w-4 mr-1" />
              Offline
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="grid md:grid-cols-4 gap-4 mb-6">
        <div className="relative">
          <MagnifyingGlassIcon className="h-5 w-5 absolute top-2 left-2 text-gray-400" />
          <input
            className="pl-8 border p-2 w-full rounded"
            placeholder="Search..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>

        <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)}>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>

        <select value={selectedRisk} onChange={e => setSelectedRisk(e.target.value)}>
          {riskLevels.map(r => <option key={r}>{r}</option>)}
        </select>

        <select
          onChange={(e) => {
            const [field, order] = e.target.value.split('-');
            setSortBy(field);
            setSortOrder(order);
          }}
        >
          <option value="changePercent-desc">Highest %</option>
          <option value="changePercent-asc">Lowest %</option>
          <option value="nav-desc">Highest NAV</option>
          <option value="nav-asc">Lowest NAV</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div>Loading...</div>
      ) : (
        <table className="w-full border">
          <thead className="bg-gray-100">
            <tr>
              <th>Fund</th>
              <th>Category</th>
              <th onClick={() => handleSort('nav')} className="cursor-pointer">NAV</th>
              <th onClick={() => handleSort('changePercent')} className="cursor-pointer">% Change</th>
              <th onClick={() => handleSort('volume')} className="cursor-pointer">Volume</th>
              <th>Risk</th>
            </tr>
          </thead>

          <tbody>
            {filteredFunds.map(fund => (
              <tr key={fund._id} className="border-t">
                <td>
                  <Link to={`/funds/${fund._id}`} className="text-blue-600">
                    {fund.fundName}
                  </Link>
                </td>

                <td>{fund.category}</td>

                <td>{formatCurrency(fund.nav)}</td>

                <td className={getChangeColor(fund.changePercent)}>
                  {formatPercentage(fund.changePercent)}
                </td>

                <td>{fund.volume || 'N/A'}</td>

                <td>{fund.riskLevel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Updates */}
      {fundUpdates.length > 0 && (
        <div className="mt-6">
          <h3>Recent Updates</h3>
          {fundUpdates.slice(0, 5).map((u, i) => (
            <div key={i} className="text-sm">
              {u.fundName} - {formatCurrency(u.nav)} ({u.changePercent}%)
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RealtimeFundList;