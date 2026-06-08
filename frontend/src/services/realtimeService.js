class RealtimeService {
  constructor() {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = 5000;
    this.subscriptions = new Set();
    this.eventListeners = new Map();
    this.isConnected = false;
    this.heartbeatInterval = null;
  }

  connect() {
    const wsUrl = `ws://localhost:5001/ws`;
    
    try {
      this.ws = new WebSocket(wsUrl);
      
      this.ws.onopen = () => {
        console.log('Connected to real-time updates');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        
        // Start heartbeat
        this.startHeartbeat();
        
        // Emit connection event
        this.emit('connected');
        
        // Subscribe to default channels
        this.subscribe(['fund_updates', 'market_updates', 'alert_updates']);
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleMessage(data);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('Disconnected from real-time updates');
        this.isConnected = false;
        this.stopHeartbeat();
        this.emit('disconnected');
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.emit('error', error);
        
        // Attempt to reconnect
        this.attemptReconnect();
      };

    } catch (error) {
      console.error('Error creating WebSocket connection:', error);
      this.attemptReconnect();
    }
  }

  handleMessage(data) {
    console.log('Received WebSocket message:', data);
    
    switch (data.type) {
      case 'connection':
        console.log(data.message);
        this.emit('connection', data);
        break;

      case 'subscription_confirmed':
        console.log('Subscribed to:', data.subscriptions);
        this.emit('subscription_confirmed', data);
        break;

      case 'fund_update':
        console.log('Fund update received:', data);
        this.emit('fund_update', data);
        break;

      case 'market_update':
        console.log('Market update received:', data);
        this.emit('market_update', data);
        break;

      case 'alert_update':
        console.log('Alert update received:', data);
        this.emit('alert_update', data);
        break;

      case 'fund_data':
        this.emit('fund_data', data);
        break;

      default:
        console.log('Unknown message type:', data.type);
        this.emit('message', data);
    }
  }

  subscribe(channels) {
    if (!this.isConnected || !this.ws) {
      console.log('Cannot subscribe - not connected');
      return;
    }

    channels.forEach(channel => this.subscriptions.add(channel));

    this.send({
      type: 'subscribe',
      subscriptions: channels
    });
  }

  unsubscribe(channels) {
    if (!this.isConnected || !this.ws) {
      return;
    }

    channels.forEach(channel => this.subscriptions.delete(channel));

    this.send({
      type: 'unsubscribe',
      subscriptions: channels
    });
  }

  send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(data));
      } catch (error) {
        console.error('Error sending WebSocket message:', error);
        this.emit('error', error);
      }
    } else {
      console.log('Cannot send message - WebSocket not connected');
      // Try to reconnect if not connected
      if (!this.ws || this.ws.readyState === WebSocket.CLOSED) {
        this.connect();
      }
    }
  }

  requestFundData(fundId) {
    this.send({
      type: 'get_fund_data',
      fundId: fundId
    });
  }

  startHeartbeat() {
    this.heartbeatInterval = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        // Send a simple heartbeat message instead of ping
        this.ws.send(JSON.stringify({ type: 'heartbeat', timestamp: Date.now() }));
      }
    }, 30000);
  }

  stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnection attempts reached');
      this.emit('reconnect_failed');
      return;
    }

    this.reconnectAttempts++;
    console.log(`Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`);

    setTimeout(() => {
      this.connect();
    }, this.reconnectInterval);
  }

  disconnect() {
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.isConnected = false;
  }

  on(event, callback) {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event).push(callback);
  }

  off(event, callback) {
    if (this.eventListeners.has(event)) {
      const listeners = this.eventListeners.get(event);
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
    }
  }

  emit(event, data) {
    if (this.eventListeners.has(event)) {
      this.eventListeners.get(event).forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Error in event listener:', error);
        }
      });
    }
  }

  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      subscriptions: Array.from(this.subscriptions),
      reconnectAttempts: this.reconnectAttempts
    };
  }
}

// Create singleton instance
const realtimeService = new RealtimeService();

export default realtimeService;
