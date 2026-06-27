import { useReducer, useCallback, useRef, useEffect } from 'react';

const CIRCUIT_STATES = {
  CLOSED: 'CLOSED',
  OPEN: 'OPEN',
  HALF_OPEN: 'HALF_OPEN'
};

const FAILURE_THRESHOLD = 3;
const TIMEOUT_DURATION = 15000; // 15 seconds

const initialState = {
  circuitState: CIRCUIT_STATES.CLOSED,
  failureCount: 0,
  lastError: null
};

function circuitBreakerReducer(state, action) {
  switch (action.type) {
    case 'SUCCESS':
      return {
        ...state,
        circuitState: CIRCUIT_STATES.CLOSED,
        failureCount: 0,
        lastError: null
      };
    case 'FAILURE':
      const newFailureCount = state.failureCount + 1;
      return {
        ...state,
        failureCount: newFailureCount,
        circuitState: newFailureCount >= FAILURE_THRESHOLD ? CIRCUIT_STATES.OPEN : state.circuitState,
        lastError: action.error
      };
    case 'OPEN_CIRCUIT':
      return {
        ...state,
        circuitState: CIRCUIT_STATES.OPEN
      };
    case 'HALF_OPEN':
      return {
        ...state,
        circuitState: CIRCUIT_STATES.HALF_OPEN
      };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

export function useCircuitBreakerFetch(url) {
  const [state, dispatch] = useReducer(circuitBreakerReducer, initialState);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (state.circuitState === CIRCUIT_STATES.OPEN) {
      timeoutRef.current = setTimeout(() => {
        dispatch({ type: 'HALF_OPEN' });
      }, TIMEOUT_DURATION);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [state.circuitState]);

  const fetchWithCircuitBreaker = useCallback(async () => {
    if (state.circuitState === CIRCUIT_STATES.OPEN) {
      throw new Error('Circuit breaker is OPEN');
    }

    try {
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      dispatch({ type: 'SUCCESS' });
      return data;
    } catch (error) {
      dispatch({ type: 'FAILURE', error: error.message });
      
      if (state.circuitState === CIRCUIT_STATES.HALF_OPEN) {
        dispatch({ type: 'OPEN_CIRCUIT' });
      }
      
      throw error;
    }
  }, [url, state.circuitState]);

  return {
    fetchData: fetchWithCircuitBreaker,
    circuitState: state.circuitState,
    failureCount: state.failureCount,
    isCircuitOpen: state.circuitState === CIRCUIT_STATES.OPEN,
    reset: () => dispatch({ type: 'RESET' })
  };
}
