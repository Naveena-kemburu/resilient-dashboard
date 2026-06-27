# Architecture Documentation

## System Overview

The Resilient React Dashboard is built with a focus on three core resilience patterns:

1. **Cross-Tab Synchronization** - Prevents redundant network requests
2. **Error Boundaries** - Isolates component failures
3. **Circuit Breaker Pattern** - Protects against cascading failures

## Component Architecture

### Frontend (React)

```
frontend/
├── src/
│   ├── components/
│   │   ├── Dashboard.jsx           # Main container with Error Boundaries
│   │   ├── ErrorBoundary.jsx       # Error isolation component
│   │   ├── RealtimeUsersWidget.jsx # 2s polling widget
│   │   ├── SalesSummaryWidget.jsx  # 5s polling widget
│   │   └── SystemHealthWidget.jsx  # 10s polling widget
│   ├── hooks/
│   │   ├── useBroadcastSync.js     # Cross-tab sync logic
│   │   └── useCircuitBreakerFetch.js # Circuit breaker state machine
│   └── setupProxy.js               # Development API proxy
└── Dockerfile
```

### Backend (Mock API)

```
mock-api/
├── server.js          # Express server with controllable failures
├── package.json
└── Dockerfile
```

## Design Patterns

### 1. BroadcastChannel Synchronization

**Problem**: Multiple tabs polling the same API waste bandwidth and server resources.

**Solution**: Leader election pattern where one tab polls and broadcasts data.

**Implementation**:
- Each tab creates a BroadcastChannel named `dashboard-sync`
- Random delay leader election on startup
- Leader posts `leader-claim` message
- Leader broadcasts all data updates
- Followers listen and update UI without polling

**Code Flow**:
```javascript
useBroadcastSync() → {
  isLeader: boolean,
  broadcast(type, payload),
  subscribe(callback)
}
```

### 2. Error Boundaries

**Problem**: JavaScript errors in one widget crash the entire application.

**Solution**: React Error Boundaries catch errors and display fallback UI.

**Implementation**:
- Each widget wrapped in separate ErrorBoundary
- `getDerivedStateFromError` captures error state
- `componentDidCatch` logs error details
- Fallback UI prevents white screen

**Code Flow**:
```jsx
<ErrorBoundary fallback={<ErrorUI />}>
  <Widget />
</ErrorBoundary>
```

### 3. Circuit Breaker Pattern

**Problem**: Continuous requests to failing APIs waste resources and delay recovery.

**Solution**: Three-state circuit breaker (CLOSED → OPEN → HALF-OPEN).

**Implementation**:
- State managed via useReducer
- Tracks consecutive failure count
- Opens after 3 failures
- Times out after 15 seconds to HALF-OPEN
- Single trial request in HALF-OPEN
- Closes on success, re-opens on failure

**State Machine**:
```
CLOSED → (3 failures) → OPEN
OPEN → (15s timeout) → HALF-OPEN
HALF-OPEN → (success) → CLOSED
HALF-OPEN → (failure) → OPEN
```

## Data Flow

### Normal Operation (Leader Tab)

```
1. Widget useEffect triggers
2. Check: isLeader? (Yes)
3. Check: isCircuitOpen? (No)
4. Call useCircuitBreakerFetch.fetchData()
5. fetch('/api/metrics/...')
6. Success → dispatch({ type: 'SUCCESS' })
7. broadcast('widget-update', data)
8. setState(data) → UI updates
9. Wait for polling interval
10. Repeat
```

### Normal Operation (Follower Tab)

```
1. Widget useEffect triggers
2. Check: isLeader? (No)
3. Subscribe to BroadcastChannel
4. Receive message from leader
5. setState(data) → UI updates
6. No network request made
```

### Circuit Breaker Flow

```
[CLOSED State]
1. API call fails
2. Increment failure count (1/3)
3. Continue polling

[After 3rd Failure]
4. Circuit opens (CLOSED → OPEN)
5. Start 15s timeout
6. Polling stops
7. Show degraded UI

[After Timeout]
8. Circuit transitions (OPEN → HALF-OPEN)
9. Make single trial request
10a. Success → CLOSED, resume polling
10b. Failure → OPEN, restart timeout
```

### Error Boundary Flow

```
[Crash Scenario]
1. Widget receives malformed JSON
2. JSON.parse() throws error
3. Rendering error occurs
4. ErrorBoundary catches with getDerivedStateFromError
5. State updates: hasError = true
6. Render fallback UI instead of children
7. Other widgets unaffected
```

## Network Optimization

### Request Deduplication

With 3 widgets polling at different intervals across 2 tabs:
- **Without sync**: 6 request streams (3 widgets × 2 tabs)
- **With sync**: 3 request streams (only leader tab)
- **Savings**: 50% reduction in network requests

### Circuit Breaker Impact

When an API fails:
- **Without breaker**: Continuous failed requests every interval
- **With breaker**: 3 attempts, then stop for 15s
- **Benefit**: Reduces load on failing service, allows time to recover

## Testing Strategy

### Unit Testing (Component Level)
- ErrorBoundary catches errors
- Circuit breaker state transitions
- BroadcastChannel message handling

### Integration Testing (System Level)
- Multiple tabs synchronization
- Circuit breaker timeout behavior
- Error isolation between widgets

### End-to-End Testing (User Flow)
- Dashboard loads all widgets
- Leader election on multiple tabs
- Failure recovery scenarios
- Cross-tab data consistency

## Deployment

### Docker Compose Architecture

```
┌─────────────────────────────────────────┐
│         Docker Network                   │
│                                          │
│  ┌─────────────┐      ┌──────────────┐ │
│  │  Frontend   │─────▶│   Mock API   │ │
│  │  (React)    │      │  (Express)   │ │
│  │  Port 3000  │      │  Port 8080   │ │
│  └─────────────┘      └──────────────┘ │
│                                          │
└─────────────────────────────────────────┘
         │                       │
         ▼                       ▼
    Host:3000              Host:8080
```

### Health Checks

Both services implement health checks:
- **Mock API**: `GET /health` returns 200
- **Frontend**: HTTP request to root returns 200
- **Startup**: Frontend waits for API to be healthy

## Performance Considerations

### Memory
- Each tab maintains: ~2MB (BroadcastChannel + React state)
- Circuit breaker: ~1KB per endpoint
- Total overhead: Minimal

### CPU
- Leader election: One-time cost on tab open
- Circuit breaker: Constant time state transitions
- Error boundaries: Zero cost unless error occurs

### Network
- Polling intervals chosen for real-world balance
- Circuit breaker prevents request storms
- Cross-tab sync eliminates redundant requests

## Security Considerations

### CORS
- Mock API allows all origins for development
- Production should restrict to specific domains

### API Failures
- Circuit breaker prevents DOS on failing services
- Exponential backoff implicit in timeout mechanism

### Error Information Disclosure
- Error boundaries log details to console only
- User sees generic error message
- No sensitive data exposed in fallback UI

## Future Enhancements

1. **Exponential Backoff**: Increase timeout with repeated failures
2. **WebSocket Upgrade**: Replace polling with push notifications
3. **Service Worker**: Cache responses for offline support
4. **Metrics Dashboard**: Track circuit breaker state over time
5. **Dynamic Polling**: Adjust intervals based on data freshness
