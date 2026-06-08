import React from 'react';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    // Update state with the latest error
    // Note: errorInfo is not available in getDerivedStateFromError
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error, errorInfo) {
    // Catch errors in any component below this boundary
    this.setState({
      hasError: true,
      error,
      errorInfo
    });

    // Log error to console for debugging
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
          <div className="text-center">
            <ExclamationTriangleIcon className="h-16 w-16 text-red-500 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Oops! Something went wrong</h1>
            <p className="text-gray-600 mb-4">An unexpected error occurred while loading this page.</p>
            
            <div className="bg-white rounded-lg shadow-lg p-6 max-w-md w-full">
              <h2 className="text-lg font-medium text-gray-900 mb-2">Error Details</h2>
              <div className="space-y-2 text-sm text-gray-600">
                <p>
                  <strong>Error:</strong> {this.state.error?.message || 'Unknown error occurred'}
                </p>
                {this.state.errorInfo && (
                  <p>
                    <strong>Component Stack:</strong>
                    <pre className="bg-gray-100 p-2 rounded text-xs overflow-auto">
                      {this.state.errorInfo.componentStack}
                    </pre>
                  </p>
                )}
              </div>
              
              <div className="mt-4">
                <button
                  onClick={this.handleRetry}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Try Again
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
