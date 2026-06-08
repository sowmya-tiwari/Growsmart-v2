const WebSocket = require('ws');
const Fund = require('../models/Fund');
const axios = require('axios');

class RealtimeService {
  constructor() {
    this.wss = null;
    this.clients = new Map();
    this.updateInterval = null;
    this.isRunning = false;
  }

  initialize(server) {
    // Create WebSocket server
    this.wss = new WebSocket.Server({ 
      server,
      path: '/ws',
      perMessageDeflate: false,
      maxPayload: 10 * 1024 * 1024 // 10MB
    });
    
    this.wss.on('connection', (ws, req) => {
      const clientId = this.generateClientId();
      this.clients.set(clientId, {
        ws,
        subscriptions: new Set(),
        lastPing: Date.now()
      });

      console.log(`Client connected: ${clientId} from ${req.socket.remoteAddress}`);
      
      // Send initial connection message
      this.sendToClient(clientId, {
        type: 'connection',
        clientId,
        message: 'Connected to real-time updates',
        timestamp: new Date()
      });

      // Handle messages from client
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          this.handleClientMessage(clientId, data);
        } catch (error) {
          console.error('Invalid message from client:', error);
        }
      });

      // Handle client disconnection
      ws.on('close', (code, reason) => {
        console.log(`Client disconnected: ${clientId} - Code: ${code}, Reason: ${reason || 'No reason provided'}`);
        this.clients.delete(clientId);
        
        // Log current client count
        console.log(`Active clients: ${this.clients.size}`);
      });

      // Handle errors
      ws.on('error', (error) => {
        console.error(`WebSocket error for client ${clientId}:`, error.message || error);
        this.clients.delete(clientId);
      });

      // Handle pong responses
      ws.on('pong', () => {
        const client = this.clients.get(clientId);
        if (client) {
          client.lastPing = Date.now();
        }
      });

      // Send periodic ping to keep connection alive
      const pingInterval = setInterval(() => {
        if (this.clients.has(clientId)) {
          const client = this.clients.get(clientId);
          if (Date.now() - client.lastPing > 30000) {
            ws.terminate();
            this.clients.delete(clientId);
            clearInterval(pingInterval);
          } else {
            ws.ping();
            client.lastPing = Date.now();
          }
        } else {
          clearInterval(pingInterval);
        }
      }, 15000);
    });

    // Start real-time data updates
    this.startRealtimeUpdates();
    
    // Add a small delay to ensure server is fully started
    setTimeout(() => {
      try {
        const address = server.address();
        if (address) {
          console.log(`WebSocket server initialized on port ${address.port}`);
          console.log(`WebSocket path: ws://localhost:${address.port}/ws`);
        } else {
          console.log('WebSocket server initialized (port unknown)');
        }
      } catch (error) {
        console.error('Error getting server address:', error);
        console.log('WebSocket server initialized (port unknown)');
      }
    }, 1000);
  }

  generateClientId() {
    return Math.random().toString(36).substr(2, 9);
  }

  handleClientMessage(clientId, data) {
    const client = this.clients.get(clientId);
    if (!client) return;

    switch (data.type) {
      case 'subscribe':
        data.subscriptions?.forEach(subscription => {
          client.subscriptions.add(subscription);
        });
        this.sendToClient(clientId, {
          type: 'subscription_confirmed',
          subscriptions: Array.from(client.subscriptions)
        });
        break;
      case 'unsubscribe':
        data.subscriptions?.forEach(subscription => {
          client.subscriptions.delete(subscription);
        });
        this.sendToClient(clientId, {
          type: 'subscription_confirmed',
          subscriptions: Array.from(client.subscriptions)
        });
        break;
      case 'get_fund_data':
        this.sendFundData(clientId, data.fundId);
        break;
      case 'heartbeat':
        // Handle heartbeat messages - just log them
        console.log(`Received heartbeat from client ${clientId}`);
        break;
      default:
        console.log('Unknown message type:', data.type);
        this.sendToClient(clientId, {
          type: 'error',
          message: 'Unknown message type'
        });
    }
  }

  sendToClient(clientId, data) {
    const client = this.clients.get(clientId);
    if (client && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(JSON.stringify(data));
    }
  }

  broadcast(data, subscription = null) {
    this.clients.forEach((client, clientId) => {
      if (!subscription || client.subscriptions.has(subscription)) {
        this.sendToClient(clientId, data);
      }
    });
  }

  async startRealtimeUpdates() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    console.log('Starting real-time data updates...');
    
    // Initial data load with error handling
    try {
      await this.broadcastRealFundUpdates();
      await this.updateMarketData();
      await this.updateAlerts();
    } catch (error) {
      console.error('Error during initial data load:', error);
    }

    // Removed the fake data setInterval loop. The system will now rely
    // on fundUpdateService to trigger real updates after the daily scraper job.

    console.log(`Real-time updates started. Connected clients: ${this.clients.size}`);
  }

  // Broadcast real data scraped from database
  async broadcastRealFundUpdates() {
    try {
      // Import the proper MutualFund model (we fallback to 'Fund' if MutualFund isn't there, 
      // but the scraper uses MutualFund.js so we import it locally here to avoid circular dep issues early)
      const MutualFundModel = require('../models/MutualFund');
      const funds = await MutualFundModel.find({ isActive: true });
      console.log(`Broadcasting real-time data for ${funds.length} scraped funds...`);
      
      const fundUpdates = funds.map(fund => {
        // Build correct object structure expected by the frontend without modifying actual DB records (no fake random numbers)
        const priceChange = fund.returns?.['1y'] || 0; // Or standard change mechanism if stored
        
        return {
          fundId: fund._id,
          fundName: fund.name,
          fundHouse: fund.fundHouse,
          category: fund.category,
          nav: fund.nav,
          previousNav: fund.previousNav || fund.nav,
          stockPrice: fund.nav,
          change: (fund.nav - (fund.previousNav || fund.nav)),
          changePercent: priceChange.toFixed ? priceChange.toFixed(2) : '0.00',
          volume: 0,
          marketCap: 0,
          riskLevel: fund.riskLevel,
          returns: fund.returns,
          lastUpdated: fund.lastUpdated
        };
      });

      // Broadcast bulk update for efficiency
      this.broadcast({
        type: 'bulk_fund_update',
        funds: fundUpdates,
        totalFunds: fundUpdates.length,
        timestamp: new Date()
      }, 'bulk_fund_updates');

      console.log(`Broadcasted real-time updates for ${fundUpdates.length} actual funds successfully`);
    } catch (error) {
      console.error('Error broadcasting real fund data:', error);
    }
  }

  async updateMarketData() {
    // Note: Live market updates logic will be implemented here driven by real API or scraper data.
    // Removed legacy random mock data generator.
  }

  async updateAlerts() {
    // Note: Alert logic will be implemented here driven by actual fund triggers.
    // Removed legacy random mock alert generator.
  }

  async sendFundData(clientId, fundId) {
    try {
      const fund = await Fund.findById(fundId);
      if (fund) {
        this.sendToClient(clientId, {
          type: 'fund_data',
          fund: fund
        });
      }
    } catch (error) {
      console.error('Error sending fund data:', error);
    }
  }

  stopRealtimeUpdates() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
      this.updateInterval = null;
    }
    this.isRunning = false;
    console.log('Real-time updates stopped');
  }

  getStats() {
    return {
      connectedClients: this.clients.size,
      isRunning: this.isRunning,
      subscriptions: Array.from(this.clients.values()).reduce((acc, client) => {
        client.subscriptions.forEach(sub => acc.add(sub));
        return acc;
      }, new Set()).size
    };
  }
}

module.exports = new RealtimeService();
