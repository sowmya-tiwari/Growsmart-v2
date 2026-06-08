const http = require('http');
const WebSocket = require('ws');

console.log('🧪 Testing WebSocket connection...');

// Test WebSocket connection
const testWebSocketConnection = () => {
  try {
    const ws = new WebSocket('ws://localhost:5001/ws');
    
    ws.on('open', () => {
      console.log('✅ WebSocket connection successful!');
      ws.send(JSON.stringify({
        type: 'subscribe',
        subscriptions: ['fund_updates', 'market_updates']
      }));
      
      // Close after 2 seconds
      setTimeout(() => {
        ws.close();
        console.log('🔌 Test completed');
        process.exit(0);
      }, 2000);
    });
    
    ws.on('error', (error) => {
      console.error('❌ WebSocket connection failed:', error.message);
      console.log('💡 Make sure the backend server is running on port 5001');
      console.log('🚀 Run: node server.js');
      process.exit(1);
    });
    
    ws.on('message', (data) => {
      console.log('📨 Received message:', JSON.parse(data));
    });
    
  } catch (error) {
    console.error('❌ Error creating WebSocket:', error.message);
    process.exit(1);
  }
};

// Test HTTP connection
const testHttpConnection = () => {
  const options = {
    hostname: 'localhost',
    port: 5001,
    path: '/api/mutual-funds',
    method: 'GET',
    timeout: 5000
  };
  
  const req = http.request(options, (res) => {
    console.log(`✅ HTTP server responding with status: ${res.statusCode}`);
    testWebSocketConnection();
  });
  
  req.on('error', (error) => {
    console.error('❌ HTTP connection failed:', error.message);
    console.log('💡 Make sure the backend server is running on port 5001');
    console.log('🚀 Run: node server.js');
    process.exit(1);
  });
  
  req.on('timeout', () => {
    console.error('❌ HTTP request timed out');
    req.destroy();
    process.exit(1);
  });
  
  req.end();
};

console.log('🔄 Testing HTTP connection first...');
testHttpConnection();
