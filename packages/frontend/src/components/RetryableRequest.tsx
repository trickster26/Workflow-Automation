import React, { useState, useEffect } from 'react';
import { AlertTriangle, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { Button } from './ui/button';

interface RetryableRequestProps {
  children: React.ReactNode;
  onRetry: () => Promise<void>;
  error: Error | null;
  isLoading: boolean;
  maxRetries?: number;
}

export const RetryableRequest: React.FC<RetryableRequestProps> = ({
  children,
  onRetry,
  error,
  isLoading,
  maxRetries = 3,
}) => {
  const [retryCount, setRetryCount] = useState(0);
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = async () => {
    if (retryCount < maxRetries) {
      setIsRetrying(true);
      setRetryCount(prev => prev + 1);
      
      try {
        await onRetry();
      } catch (error) {
        console.error('Retry failed:', error);
      } finally {
        setIsRetrying(false);
      }
    }
  };

  // Auto-retry for network errors
  useEffect(() => {
    if (error && !isRetrying && retryCount < maxRetries) {
      const isNetworkError = error.message.toLowerCase().includes('network') ||
                            error.message.toLowerCase().includes('connection') ||
                            error.message.toLowerCase().includes('timeout');
      
      if (isNetworkError) {
        const retryDelay = Math.min(1000 * Math.pow(2, retryCount), 10000); // Exponential backoff
        const timer = setTimeout(() => {
          handleRetry();
        }, retryDelay);
        
        return () => clearTimeout(timer);
      }
    }
  }, [error, retryCount, maxRetries, isRetrying]);

  // Reset retry count when request succeeds
  useEffect(() => {
    if (!error && !isLoading) {
      setRetryCount(0);
    }
  }, [error, isLoading]);

  if (error && !isLoading && !isRetrying) {
    const isNetworkError = error.message.toLowerCase().includes('network') ||
                          error.message.toLowerCase().includes('connection') ||
                          error.message.toLowerCase().includes('timeout');
    
    return (
      <div className="flex flex-col items-center justify-center p-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
        <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full mb-4">
          {isNetworkError ? (
            <WifiOff className="h-6 w-6 text-red-600" />
          ) : (
            <AlertTriangle className="h-6 w-6 text-red-600" />
          )}
        </div>
        
        <h3 className="text-lg font-semibold text-gray-900 mb-2">
          {isNetworkError ? 'Connection Error' : 'Request Failed'}
        </h3>
        
        <p className="text-gray-600 text-center mb-4">
          {isNetworkError 
            ? 'Unable to connect to the server. Please check your internet connection.'
            : error.message || 'An unexpected error occurred.'
          }
        </p>

        <div className="flex items-center gap-4">
          <Button
            onClick={handleRetry}
            disabled={retryCount >= maxRetries}
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            {retryCount >= maxRetries ? 'Max Retries Reached' : `Retry (${retryCount}/${maxRetries})`}
          </Button>

          {isNetworkError && (
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <WifiOff className="h-4 w-4" />
              <span>Check connection</span>
            </div>
          )}
        </div>

        {retryCount > 0 && (
          <p className="text-xs text-gray-500 mt-3">
            Auto-retry in progress... Attempt {retryCount} of {maxRetries}
          </p>
        )}
      </div>
    );
  }

  if (isLoading || isRetrying) {
    return (
      <div className="flex flex-col items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-600 text-center">
          {isRetrying ? 'Retrying...' : 'Loading...'}
        </p>
        {isRetrying && (
          <p className="text-xs text-gray-500 mt-2">
            Retry attempt {retryCount} of {maxRetries}
          </p>
        )}
      </div>
    );
  }

  return <>{children}</>;
};

export default RetryableRequest;