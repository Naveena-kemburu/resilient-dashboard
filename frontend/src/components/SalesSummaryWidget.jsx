import React, { useState, useEffect, useCallback } from 'react';
import { useBroadcastSync } from '../hooks/useBroadcastSync';
import { useCircuitBreakerFetch } from '../hooks/useCircuitBreakerFetch';

const API_URL = '/api';
const POLL_INTERVAL = 5000; // 5 seconds

function SalesSummaryWidget() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { isLeader, broadcast, subscribe } = useBroadcastSync();
  const { fetchData, isCircuitOpen, circuitState } = useCircuitBreakerFetch(`${API_URL}/metrics/sales`);

  const fetchSalesData = useCallback(async () => {
    if (!isLeader) return;

    try {
      const result = await fetchData();
      setData(result);
      setLoading(false);
      broadcast('sales-update', result);
    } catch (error) {
      console.error('Failed to fetch sales data:', error);
      setLoading(false);
    }
  }, [isLeader, fetchData, broadcast]);

  useEffect(() => {
    const unsubscribe = subscribe((message) => {
      if (message.type === 'sales-update') {
        setData(message.payload);
        setLoading(false);
      }
    });

    return unsubscribe;
  }, [subscribe]);

  useEffect(() => {
    if (!isLeader || isCircuitOpen) return;

    fetchSalesData();
    const interval = setInterval(fetchSalesData, POLL_INTERVAL);

    return () => clearInterval(interval);
  }, [isLeader, isCircuitOpen, fetchSalesData]);

  if (isCircuitOpen) {
    return (
      <div className="widget" data-testid="widget-sales-summary">
        <div data-testid="degraded-state-sales" className="degraded-state">
          <h3>Sales Summary</h3>
          <p>⚠️ Service temporarily unavailable</p>
          <p>Circuit breaker is open. Retrying in a few seconds...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="widget" data-testid="widget-sales-summary">
        <h3>Sales Summary</h3>
        <p>Loading...</p>
      </div>
    );
  }

  // Intentionally throw error if data structure is corrupted
  if (data && (typeof data.totalSales !== 'number' || typeof data.transactions !== 'number')) {
    throw new Error('Invalid data structure');
  }

  return (
    <div className="widget" data-testid="widget-sales-summary">
      <h3>Sales Summary</h3>
      <div className="metrics-grid">
        <div className="metric">
          <div className="value">${(data?.totalSales || 0).toLocaleString()}</div>
          <div className="label">Total Sales</div>
        </div>
        <div className="metric">
          <div className="value">{data?.transactions || 0}</div>
          <div className="label">Transactions</div>
        </div>
      </div>
      <div className="status">
        {isLeader ? '🔴 Leader' : '⚪ Follower'} | Circuit: {circuitState}
      </div>
    </div>
  );
}

export default SalesSummaryWidget;
