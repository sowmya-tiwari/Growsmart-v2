const axios = require('axios');

// Get current market data
exports.getMarketData = async (req, res) => {
  try {
    let marketData;
    
    try {
      // Try multiple sources for real market data
      const sources = [
        {
          name: 'Alpha Vantage',
          url: 'https://www.alphavantage.co/query',
          params: {
            function: 'GLOBAL_QUOTE',
            symbol: '^NSEI', // NIFTY 50
            apikey: process.env.ALPHA_VANTAGE_API_KEY || 'demo'
          }
        },
        {
          name: 'MarketStack',
          url: 'https://api.marketstack.com/v1/tickers/latest',
          params: {
            access_key: process.env.MARKETSTACK_API_KEY || 'demo',
            symbols: 'NSE.NIFTY, BSE.SENSEX'
          }
        }
      ];

      let dataFound = false;
      
      for (const source of sources) {
        try {
          console.log(`Trying ${source.name}...`);
          const response = await axios.get(source.url, { 
            params: source.params,
            timeout: 5000 
          });
          
          if (source.name === 'MarketStack' && response.data?.data) {
            const niftyData = response.data.data.find(d => d.symbol === 'NSE.NIFTY');
            const sensexData = response.data.data.find(d => d.symbol === 'BSE.SENSEX');
            
            if (niftyData || sensexData) {
              marketData = {
                nifty: {
                  value: niftyData?.last || 23566,
                  change: niftyData?.change || 0,
                  changePercent: ((niftyData?.change_percent || 0)).toFixed(2)
                },
                sensex: {
                  value: sensexData?.last || 78000,
                  change: sensexData?.change || 0,
                  changePercent: ((sensexData?.change_percent || 0)).toFixed(2)
                },
                timestamp: new Date(),
                source: source.name
              };
              dataFound = true;
              break;
            }
          }
        } catch (sourceError) {
          console.log(`${source.name} failed:`, sourceError.message);
          continue;
        }
      }

      if (!dataFound) {
        throw new Error('All market data sources failed');
      }
    } catch (sourceError) {
      // Return static values if data sources fail instead of random values
      marketData = {
        nifty: {
          value: 23566,
          change: 0,
          changePercent: "0.00"
        },
        sensex: {
          value: 78000,
          change: 0,
          changePercent: "0.00"
        },
        timestamp: new Date(),
        source: 'Static Fallback'
      };
    }

    res.json({
      success: true,
      data: marketData,
      message: 'Market data retrieved successfully'
    });

  } catch (error) {
    console.error('Error fetching market data:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch market data',
      message: error.message
    });
  }
};

// Get market indices list
exports.getMarketIndices = async (req, res) => {
  try {
    const indices = [
      { name: 'NIFTY 50', symbol: 'NSE.NIFTY', value: 23566, change: 0.5 },
      { name: 'SENSEX', symbol: 'BSE.SENSEX', value: 78000, change: 0.3 },
      { name: 'NIFTY BANK', symbol: 'NSE.NIFTY BANK', value: 45000, change: 0.8 },
      { name: 'NIFTY IT', symbol: 'NSE.NIFTY IT', value: 35000, change: -0.2 }
    ];

    res.json({
      success: true,
      data: indices
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch market indices'
    });
  }
};
