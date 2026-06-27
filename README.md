# Resilient React Dashboard with Cross-Tab Sync

A production-ready analytics dashboard demonstrating advanced frontend resilience patterns including cross-tab synchronization, error boundaries, and circuit breaker implementation.

## Features

- **Multi-Widget Dashboard**: Real-time users, sales summary, and system health widgets
- **Cross-Tab Synchronization**: BroadcastChannel API prevents redundant network requests across tabs
- **Error Boundaries**: Component-level error isolation
- **Circuit Breaker Pattern**: Client-side resilience against failing APIs
- **Docker Containerization**: Full stack deployment with Docker Compose

## Architecture

The application consists of two services:
- **Frontend**: React application with resilience patterns
- **Mock API**: Express server simulating data sources with controllable failure modes

### Key Patterns Implemented

1. **BroadcastChannel Sync**: Only one tab polls APIs; others receive updates via broadcast
2. **Error Boundaries**: Each widget wrapped independently to prevent cascade failures
3. **Circuit Breaker**: After 3 consecutive failures, circuit opens for 15s before retry

## Prerequisites

- Docker
- Docker Compose

## Setup and Run

1. Clone the repository
2. Copy environment variables:
   ```bash
   cp .env.example .env
   ```
3. Start all services:
   ```bash
   docker-compose up -d --build
   ```
4. Access the dashboard at http://localhost:3000

## Testing Resilience

The mock API provides control endpoints to test resilience patterns:

### Simulate API Failures
```bash
curl -X POST http://localhost:8080/api/control/fail/sales
```

### Recover Failed API
```bash
curl -X POST http://localhost:8080/api/control/recover/sales
```

### Trigger Malformed Response (Error Boundary Test)
```bash
curl -X POST http://localhost:8080/api/control/crash/realtime
```

Available sources: `realtime`, `sales`, `system`

## Cross-Tab Testing

1. Open http://localhost:3000 in two browser tabs
2. Open Developer Tools → Network tab in both
3. Observe: Only one tab makes API requests
4. Verify: Both tabs display synchronized data

## Technical Choices

### React with Hooks
Used functional components with hooks for cleaner state management and better composition of cross-cutting concerns (circuit breaker, broadcast sync).

### Custom Circuit Breaker Hook
Implemented as `useCircuitBreakerFetch` using `useReducer` for explicit state machine management (CLOSED → OPEN → HALF-OPEN).

### BroadcastChannel API
Native browser API for cross-tab communication without external dependencies or server involvement.

### Express for Mock API
Lightweight server with in-memory state for controllable failure simulation.

## Project Structure

```
.
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── ErrorBoundary.jsx
│   │   │   ├── RealtimeUsersWidget.jsx
│   │   │   ├── SalesSummaryWidget.jsx
│   │   │   └── SystemHealthWidget.jsx
│   │   ├── hooks/
│   │   │   ├── useBroadcastSync.js
│   │   │   └── useCircuitBreakerFetch.js
│   │   └── App.js
│   └── Dockerfile
├── mock-api/
│   ├── server.js
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## Widget Polling Intervals

- Real-Time Users: 2 seconds
- Sales Summary: 5 seconds
- System Health: 10 seconds


