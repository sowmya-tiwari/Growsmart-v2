import React, { useState, useEffect } from 'react';
import { 
  WifiIcon, 
  ExclamationTriangleIcon,
  SignalSlashIcon 
} from '@heroicons/react/24/outline';

const WebsocketStatus = () => {
  const [status, setStatus] = useState('disconnected');
  const [message, setMessage] = useState('Checking connection...');

  useEffect(() => {
    // Check if backend is running
    const checkConnection = async () => {
      try {
        const response = await fetch('http://localhost:5001/api/mutual-funds?limit=1');
        if (response.ok) {
          setStatus('connected');
          setMessage('Backend server is running');
          
          // Try WebSocket connection
          try {
            const ws = new WebSocket('ws://localhost:5001/ws');
            
            ws.onopen = () => {
              setStatus('websocket-connected');
              setMessage('Real-time updates active');
              ws.close();
            };
            
            ws.onerror = () => {
              setStatus('http-only');
              setMessage('Backend running, WebSocket issues');
            };
            
            setTimeout(() => {
              if (ws.readyState === WebSocket.CONNECTING) {
                ws.close();
                setStatus('http-only');
                setMessage('Backend running, WebSocket not responding');
              }
            }, 3000);
            
          } catch (error) {
            setStatus('http-only');
            setMessage('Backend running, WebSocket failed');
          }
        } else {
          setStatus('error');
          setMessage('Backend server not responding');
        }
      } catch (error) {
        setStatus('disconnected');
        setMessage('Backend server not running');
      }
    };

    checkConnection();
    const interval = setInterval(checkConnection, 10000);
    
    return () => clearInterval(interval);
  }, []);

  const getStatusIcon = () => {
    switch (status) {
      case 'websocket-connected':
        return <WifiIcon className="h-5 w-5 text-green-500" />;
      case 'http-only':
        return <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500" />;
      case 'connected':
        return <WifiIcon className="h-5 w-5 text-green-500" />;
      case 'error':
      case 'disconnected':
      default:
        return <SignalSlashIcon className="h-5 w-5 text-red-500" />;
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'websocket-connected':
      case 'connected':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'http-only':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'error':
      case 'disconnected':
      default:
        return 'text-red-600 bg-red-50 border-red-200';
    }
  };

  return (
    <div className={`fixed top-4 right-4 z-50 px-4 py-2 rounded-lg border ${getStatusColor()} shadow-lg`}>
      <div className="flex items-center space-x-2">
        {getStatusIcon()}
        <div className="text-sm font-medium">
          <div>Connection Status</div>
          <div className="text-xs opacity-75">{message}</div>
        </div>
      </div>
    </div>
  );
};

export default WebsocketStatus;
