import React, { useState, useEffect, useCallback } from 'react';
import { useBroadcastSync } from '../hooks/useBroadcastSync';
import { useCircuitBreakerFetch } from '../hooks/useCircuitBreakerFetch';

const API_URL = '/api';
const POLL_INTERVAL = 2000; // 2 seconds

function RealtimeUsersWidget() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { isLeader, broadcast, subscribe } = useBroadcastSync();
  const { fetchData, isCircuitOpen, circuitState } = useCircuitBreakerFetch(`${API_URL}/metrics/realtime`);

  const fetchRealtimeData = useCallback(async () => {
    if (!isLeader) return;

    try {
      const result = await fetchData();
      setData(result);
      setLoading(false);
      broadcast('realtime-update', result);
    } catch (error) {
      console.error('Failed to fetch realtime data:', error);
      setLoading(false);
    }
  }, [isLeader, fetchData, broadcast]);

  useEffect(() => {
    const unsubscribe = subscribe((message) => {
      if (message.type === 'realtime-update') {
        setData(message.payload);
        setLoading(false);
      }
    });

    return unsubscribe;
  }, [subscribe]);

  useEffect(() => {
    if (!isLeader || isCircuitOpen) return;

    fetchRealtimeData();
    const interval = setInterval(fetchRealtimeData, POLL_INTERVAL);

    return () => clearInterval(interval);
  }, [isLeader, isCircuitOpen, fetchRealtimeData]);

  if (isCircuitOpen) {
    return (
      <div className="widget" data-testid="widget-realtime-users">
        <div data-testid="degraded-state-realtime" className="degraded-state">
          <h3>Real-Time Users</h3>
          <p>⚠️ Service temporarily unavailable</p>
          <p>Circuit breaker is open. Retrying in a few seconds...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="widget" data-testid="widget-realtime-users">
        <h3>Real-Time Users</h3>
        <p>Loading...</p>
      </div>
    );
  }

  // Intentionally throw error if data structure is corrupted
  if (data && typeof data.users !== 'number') {
    throw new Error('Invalid data structure');
  }

  return (
    <div className="widget" data-testid="widget-realtime-users">
      <h3>Real-Time Users</h3>
      <div className="metric">
        <div className="value">{data?.users || 0}</div>
        <div className="label">Active Users</div>
      </div>
      <div className="status">
        {isLeader ? '🔴 Leader' : '⚪ Follower'} | Circuit: {circuitState}
      </div>
    </div>
  );
}

export default RealtimeUsersWidget;
