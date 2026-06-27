import React, { useState, useEffect, useCallback } from 'react';
import { useBroadcastSync } from '../hooks/useBroadcastSync';
import { useCircuitBreakerFetch } from '../hooks/useCircuitBreakerFetch';

const API_URL = '/api';
const POLL_INTERVAL = 10000; // 10 seconds

function SystemHealthWidget() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { isLeader, broadcast, subscribe } = useBroadcastSync();
  const { fetchData, isCircuitOpen, circuitState } = useCircuitBreakerFetch(`${API_URL}/metrics/system`);

  const fetchSystemData = useCallback(async () => {
    if (!isLeader) return;

    try {
      const result = await fetchData();
      setData(result);
      setLoading(false);
      broadcast('system-update', result);
    } catch (error) {
      console.error('Failed to fetch system data:', error);
      setLoading(false);
    }
  }, [isLeader, fetchData, broadcast]);

  useEffect(() => {
    const unsubscribe = subscribe((message) => {
      if (message.type === 'system-update') {
        setData(message.payload);
        setLoading(false);
      }
    });

    return unsubscribe;
  }, [subscribe]);

  useEffect(() => {
    if (!isLeader || isCircuitOpen) return;

    fetchSystemData();
    const interval = setInterval(fetchSystemData, POLL_INTERVAL);

    return () => clearInterval(interval);
  }, [isLeader, isCircuitOpen, fetchSystemData]);

  if (isCircuitOpen) {
    return (
      <div className="widget" data-testid="widget-system-health">
        <div data-testid="degraded-state-system" className="degraded-state">
          <h3>System Health</h3>
          <p>⚠️ Service temporarily unavailable</p>
          <p>Circuit breaker is open. Retrying in a few seconds...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="widget" data-testid="widget-system-health">
        <h3>System Health</h3>
        <p>Loading...</p>
      </div>
    );
  }

  // Intentionally throw error if data structure is corrupted
  if (data && (typeof data.cpuUsage !== 'number' || typeof data.memoryUsage !== 'number')) {
    throw new Error('Invalid data structure');
  }

  const cpuPercent = ((data?.cpuUsage || 0) * 100).toFixed(1);
  const memoryPercent = ((data?.memoryUsage || 0) * 100).toFixed(1);

  return (
    <div className="widget" data-testid="widget-system-health">
      <h3>System Health</h3>
      <div className="metrics-grid">
        <div className="metric">
          <div className="value">{cpuPercent}%</div>
          <div className="label">CPU Usage</div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${cpuPercent}%` }}></div>
          </div>
        </div>
        <div className="metric">
          <div className="value">{memoryPercent}%</div>
          <div className="label">Memory Usage</div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${memoryPercent}%` }}></div>
          </div>
        </div>
      </div>
      <div className="status">
        {isLeader ? '🔴 Leader' : '⚪ Follower'} | Circuit: {circuitState}
      </div>
    </div>
  );
}

export default SystemHealthWidget;
