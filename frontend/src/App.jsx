import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import EnhancedFundList from './pages/EnhancedFundList';
import AMFIFunds from './pages/AMFIFunds';
import EnhancedFundDetail from './pages/EnhancedFundDetail';
import FundDetail from './pages/FundDetail';
import Recommendations from './pages/Recommendations';
import SIPCalculator from './pages/SIPCalculator';
import CompareFunds from './pages/CompareFunds';
import Alerts from './pages/Alerts';
import Chatbot from './pages/Chatbot';
import PortfolioOptimizer from './pages/PortfolioOptimizer';
import RealtimeStatus from './components/RealtimeStatus';
import EnhancedErrorBoundary from './components/EnhancedErrorBoundary';
import { fundAPI } from './services/api';
import realtimeService from './services/realtimeService';
import enhancedAPI from './services/enhancedApi';

function App() {
  const [loading, setLoading] = useState(true);
  const [fundsLoaded, setFundsLoaded] = useState(false);

  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('🔄 Initializing app with advanced API...');
        
        // Initialize real-time service
        realtimeService.connect();
        
          if (response.data.funds.length === 0 && !fundsLoaded) {
            console.log('📦 Database is currently empty. Run the backend scraper to populate funds.');
          } else {
            console.log('✅ Funds data already available');
            setFundsLoaded(true);
          }
        } catch (error) {
        console.error('❌ Error initializing app:', error);
        // Don't fail completely, just log and continue
        console.log('🔄 App will continue without initial data load');
      } finally {
        setLoading(false);
        console.log('🎉 App initialization completed!');
      }
    };

    initializeApp();
  }, [fundsLoaded]);

  // Cleanup real-time service on unmount
  useEffect(() => {
    return () => {
      realtimeService.disconnect();
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading Smart Mutual Fund Analyzer...</p>
        </div>
      </div>
    );
  }

  return (
    <EnhancedErrorBoundary>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <main className="container mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/funds" element={<EnhancedFundList />} />
              <Route path="/amfi-funds" element={<AMFIFunds />} />
              <Route path="/funds/:id" element={<FundDetail />} />
              <Route path="/fund/:code" element={<EnhancedFundDetail />} />
              <Route path="/recommendations" element={<Recommendations />} />
              <Route path="/sip-calculator" element={<SIPCalculator />} />
              <Route path="/compare" element={<CompareFunds />} />
              <Route path="/alerts" element={<Alerts />} />
              <Route path="/chat" element={<Chatbot />} />
              <Route path="/portfolio-optimizer" element={<PortfolioOptimizer />} />
            </Routes>
          </main>
          <RealtimeStatus />
        </div>
      </Router>
    </EnhancedErrorBoundary>
  );
}

export default App;
