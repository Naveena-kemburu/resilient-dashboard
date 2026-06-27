import { useEffect, useRef, useState } from 'react';

const CHANNEL_NAME = 'dashboard-sync';

export function useBroadcastSync() {
  const channelRef = useRef(null);
  const [isLeader, setIsLeader] = useState(false);
  const leaderCheckRef = useRef(null);

  useEffect(() => {
    channelRef.current = new BroadcastChannel(CHANNEL_NAME);
    
    // Simple leader election: random delay, then claim leadership
    const delay = Math.random() * 1000;
    leaderCheckRef.current = setTimeout(() => {
      setIsLeader(true);
    }, delay);

    // Listen for other leaders
    const handleMessage = (event) => {
      if (event.data.type === 'leader-claim') {
        // Another tab claimed leadership first
        if (leaderCheckRef.current) {
          clearTimeout(leaderCheckRef.current);
        }
        setIsLeader(false);
      }
    };

    channelRef.current.addEventListener('message', handleMessage);

    return () => {
      if (channelRef.current) {
        channelRef.current.close();
      }
      if (leaderCheckRef.current) {
        clearTimeout(leaderCheckRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (isLeader && channelRef.current) {
      channelRef.current.postMessage({ type: 'leader-claim' });
    }
  }, [isLeader]);

  const broadcast = (type, payload) => {
    if (channelRef.current && isLeader) {
      channelRef.current.postMessage({ type, payload });
    }
  };

  const subscribe = (callback) => {
    if (!channelRef.current) return () => {};

    const handleMessage = (event) => {
      if (event.data.type !== 'leader-claim') {
        callback(event.data);
      }
    };

    channelRef.current.addEventListener('message', handleMessage);

    return () => {
      if (channelRef.current) {
        channelRef.current.removeEventListener('message', handleMessage);
      }
    };
  };

  return {
    isLeader,
    broadcast,
    subscribe,
    channel: channelRef.current
  };
}
