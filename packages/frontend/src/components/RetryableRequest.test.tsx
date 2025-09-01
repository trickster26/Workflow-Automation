import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { RetryableRequest } from './RetryableRequest';

describe('RetryableRequest', () => {
  it('renders children when there is no error', () => {
    const mockRetry = vi.fn();
    
    render(
      <RetryableRequest 
        onRetry={mockRetry} 
        error={null} 
        isLoading={false}
      >
        <div>Success content</div>
      </RetryableRequest>
    );

    expect(screen.getByText('Success content')).toBeInTheDocument();
  });

  it('shows loading state', () => {
    const mockRetry = vi.fn();
    
    render(
      <RetryableRequest 
        onRetry={mockRetry} 
        error={null} 
        isLoading={true}
      >
        <div>Content</div>
      </RetryableRequest>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('shows error state with retry button', () => {
    const mockRetry = vi.fn();
    const error = new Error('Test error message');
    
    render(
      <RetryableRequest 
        onRetry={mockRetry} 
        error={error} 
        isLoading={false}
      >
        <div>Content</div>
      </RetryableRequest>
    );

    expect(screen.getByText('Request Failed')).toBeInTheDocument();
    expect(screen.getByText('Test error message')).toBeInTheDocument();
    expect(screen.getByText('Retry (0/3)')).toBeInTheDocument();
  });

  it('shows network error state', () => {
    const mockRetry = vi.fn();
    const error = new Error('Network connection failed');
    
    render(
      <RetryableRequest 
        onRetry={mockRetry} 
        error={error} 
        isLoading={false}
      >
        <div>Content</div>
      </RetryableRequest>
    );

    expect(screen.getByText('Connection Error')).toBeInTheDocument();
    expect(screen.getByText('Unable to connect to the server. Please check your internet connection.')).toBeInTheDocument();
    expect(screen.getByText('Check connection')).toBeInTheDocument();
  });

  it('calls onRetry when retry button is clicked', async () => {
    const mockRetry = vi.fn().mockResolvedValue(undefined);
    const error = new Error('Test error');
    
    render(
      <RetryableRequest 
        onRetry={mockRetry} 
        error={error} 
        isLoading={false}
      >
        <div>Content</div>
      </RetryableRequest>
    );

    fireEvent.click(screen.getByText('Retry (0/3)'));

    await waitFor(() => {
      expect(mockRetry).toHaveBeenCalledTimes(1);
    });
  });

  it('disables retry button after max retries', () => {
    const mockRetry = vi.fn();
    const error = new Error('Test error');
    
    render(
      <RetryableRequest 
        onRetry={mockRetry} 
        error={error} 
        isLoading={false}
        maxRetries={1}
      >
        <div>Content</div>
      </RetryableRequest>
    );

    const retryButton = screen.getByText('Retry (0/1)');
    fireEvent.click(retryButton);

    // After first retry attempt fails, button should be disabled
    expect(screen.getByText('Max Retries Reached')).toBeDisabled();
  });
});