import React from 'react';
import ErrorBoundary from './ErrorBoundary';
import RealtimeUsersWidget from './RealtimeUsersWidget';
import SalesSummaryWidget from './SalesSummaryWidget';
import SystemHealthWidget from './SystemHealthWidget';

function Dashboard() {
  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Analytics Dashboard</h1>
        <p>Resilient multi-widget dashboard with cross-tab synchronization</p>
      </header>
      
      <div className="widgets-container">
        <ErrorBoundary 
          fallback={
            <div className="widget error-widget" data-testid="error-fallback-realtime">
              <h3>Real-Time Users</h3>
              <p>❌ Error loading widget</p>
              <p>This widget encountered an error but other widgets continue to function.</p>
            </div>
          }
        >
          <RealtimeUsersWidget />
        </ErrorBoundary>

        <ErrorBoundary 
          fallback={
            <div className="widget error-widget" data-testid="error-fallback-sales">
              <h3>Sales Summary</h3>
              <p>❌ Error loading widget</p>
              <p>This widget encountered an error but other widgets continue to function.</p>
            </div>
          }
        >
          <SalesSummaryWidget />
        </ErrorBoundary>

        <ErrorBoundary 
          fallback={
            <div className="widget error-widget" data-testid="error-fallback-system">
              <h3>System Health</h3>
              <p>❌ Error loading widget</p>
              <p>This widget encountered an error but other widgets continue to function.</p>
            </div>
          }
        >
          <SystemHealthWidget />
        </ErrorBoundary>
      </div>
    </div>
  );
}

export default Dashboard;
