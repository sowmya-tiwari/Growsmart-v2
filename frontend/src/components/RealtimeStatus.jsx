import React from 'react';
import { WifiIcon, SignalSlashIcon, ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@heroicons/react/24/outline';
import useRealtime from '../hooks/useRealtime';

const RealtimeStatus = ({ showStats = false }) => {
  const { isConnected, connectionStatus, fundUpdates, marketData } = useRealtime();

  const getConnectionColor = () => {
    switch (connectionStatus) {
      case 'connected': return 'text-green-600';
      case 'disconnected': return 'text-gray-400';
      case 'error': return 'text-red-600';
      default: return 'text-gray-400';
    }
  };

  const getConnectionText = () => {
    switch (connectionStatus) {
      case 'connected': return 'Live';
      case 'disconnected': return 'Offline';
      case 'error': return 'Error';
      default: return 'Connecting...';
    }
  };

  return (
    <div className="flex items-center space-x-4">
      {/* Connection Status */}
      <div className={`flex items-center ${getConnectionColor()}`}>
        {isConnected ? (
          <WifiIcon className="h-5 w-5 mr-1" />
        ) : (
          <SignalSlashIcon className="h-5 w-5 mr-1" />
        )}
        <span className="text-sm font-medium">{getConnectionText()}</span>
      </div>

      {/* Market Data */}
      {showStats && marketData && (
        <div className="flex items-center space-x-3 text-sm">
          <div className="flex items-center">
            <span className="text-gray-600">NIFTY:</span>
            <span className="ml-1 font-medium">{marketData.nifty?.value?.toFixed(0)}</span>
            {marketData.nifty?.change >= 0 ? (
              <ArrowTrendingUpIcon className="h-4 w-4 text-green-600 ml-1" />
            ) : (
              <ArrowTrendingDownIcon className="h-4 w-4 text-red-600 ml-1" />
            )}
          </div>
          
          <div className="flex items-center">
            <span className="text-gray-600">SENSEX:</span>
            <span className="ml-1 font-medium">{marketData.sensex?.value?.toFixed(0)}</span>
            {marketData.sensex?.change >= 0 ? (
              <ArrowTrendingUpIcon className="h-4 w-4 text-green-600 ml-1" />
            ) : (
              <ArrowTrendingDownIcon className="h-4 w-4 text-red-600 ml-1" />
            )}
          </div>
        </div>
      )}

      {/* Update Count */}
      {showStats && fundUpdates.length > 0 && (
        <div className="text-sm text-gray-600">
          <span>{fundUpdates.length} updates</span>
        </div>
      )}
    </div>
  );
};

export default RealtimeStatus;
