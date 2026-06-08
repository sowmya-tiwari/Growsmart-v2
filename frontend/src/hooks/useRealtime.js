import { useState, useEffect, useCallback } from 'react';
import realtimeService from '../services/realtimeService';

export const useRealtime = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [fundUpdates, setFundUpdates] = useState([]);
  const [allFunds, setAllFunds] = useState([]);
  const [marketData, setMarketData] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [connectionStatus, setConnectionStatus] = useState('disconnected');

  useEffect(() => {
    // Connect to real-time service
    realtimeService.connect();

    // Set up event listeners
    const handleConnected = () => {
      setIsConnected(true);
      setConnectionStatus('connected');
    };

    const handleDisconnected = () => {
      setIsConnected(false);
      setConnectionStatus('disconnected');
    };

    const handleFundUpdate = (data) => {
      console.log('Fund update received:', data);
      setFundUpdates(prev => {
        const existingIndex = prev.findIndex(update => update.fundId === data.fundId);
        if (existingIndex >= 0) {
          const newUpdates = [...prev];
          newUpdates[existingIndex] = data;
          return newUpdates;
        }
        return [data, ...prev].slice(0, 50); // Keep only last 50 updates
      });

      // Also update all funds list
      setAllFunds(prev => {
        const existingIndex = prev.findIndex(fund => fund._id === data.fundId);
        if (existingIndex >= 0) {
          const newFunds = [...prev];
          newFunds[existingIndex] = { ...newFunds[existingIndex], ...data };
          return newFunds;
        }
        return prev;
      });
    };

    const handleBulkFundUpdate = (data) => {
      console.log('Bulk fund update received:', data);
      setAllFunds(prev => {
        const updatedFunds = [...prev];
        data.funds.forEach(fundUpdate => {
          const existingIndex = updatedFunds.findIndex(fund => fund._id === fundUpdate.fundId);
          if (existingIndex >= 0) {
            updatedFunds[existingIndex] = { ...updatedFunds[existingIndex], ...fundUpdate };
          }
        });
        return updatedFunds;
      });
    };

    const handleMarketUpdate = (data) => {
      console.log('useRealtime - Market update received:', data);
      setMarketData(data.data);
    };

    const handleAlertUpdate = (data) => {
      setAlerts(prev => [data.alert, ...prev].slice(0, 20)); // Keep only last 20 alerts
    };

    const handleError = (error) => {
      console.error('Real-time error:', error);
      setConnectionStatus('error');
    };

    // Register event listeners
    realtimeService.on('connected', handleConnected);
    realtimeService.on('disconnected', handleDisconnected);
    realtimeService.on('fund_update', handleFundUpdate);
    realtimeService.on('bulk_fund_update', handleBulkFundUpdate);
    realtimeService.on('market_update', handleMarketUpdate);
    realtimeService.on('alert_update', handleAlertUpdate);
    realtimeService.on('error', handleError);

    // Cleanup
    return () => {
      realtimeService.off('connected', handleConnected);
      realtimeService.off('disconnected', handleDisconnected);
      realtimeService.off('fund_update', handleFundUpdate);
      realtimeService.off('bulk_fund_update', handleBulkFundUpdate);
      realtimeService.off('market_update', handleMarketUpdate);
      realtimeService.off('alert_update', handleAlertUpdate);
      realtimeService.off('error', handleError);
    };
  }, []);

  const subscribeToFunds = useCallback(() => {
    realtimeService.subscribe(['fund_updates', 'bulk_fund_updates']);
  }, []);

  const subscribeToMarket = useCallback(() => {
    realtimeService.subscribe(['market_updates']);
  }, []);

  const subscribeToAlerts = useCallback(() => {
    realtimeService.subscribe(['alert_updates']);
  }, []);

  const requestFundData = useCallback((fundId) => {
    realtimeService.requestFundData(fundId);
  }, []);

  const loadAllFunds = useCallback(async () => {
    try {
      // Try MF API first, then fallback to regular API
      const response = await fetch('http://localhost:5001/api/funds?useRealData=true&limit=1000');
      const result = await response.json();
      
      if (result.success && result.funds) {
        setAllFunds(result.funds);
        console.log(`✅ Loaded ${result.funds.length} funds from MF API`);
      } else if (result.funds) {
        setAllFunds(result.funds);
        console.log(`✅ Loaded ${result.funds.length} funds from database`);
      } else {
        console.error('❌ No funds data available');
        setAllFunds([]);
      }
    } catch (error) {
      console.error('💥 Error loading funds:', error);
      setAllFunds([]);
    }
  }, []);

  const clearUpdates = useCallback(() => {
    setFundUpdates([]);
  }, []);

  return {
    isConnected,
    connectionStatus,
    fundUpdates,
    allFunds,
    marketData,
    alerts,
    subscribeToFunds,
    subscribeToMarket,
    subscribeToAlerts,
    requestFundData,
    loadAllFunds,
    clearUpdates
  };
};

export default useRealtime;
