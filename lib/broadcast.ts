type ChannelEvent = {
  type: string; // e.g., 'product:created', 'product:updated', 'customer:created'
  payload?: any;
};

const channelName = 'little-honey-pos-channel';

export const sendEvent = (event: ChannelEvent) => {
  try {
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      const bc = new (window as any).BroadcastChannel(channelName);
      bc.postMessage(event);
      bc.close();
    } else if (typeof window !== 'undefined' && (window as any).localStorage) {
      // Fallback: use localStorage event
      (window as any).localStorage.setItem('lhb-pos-event', JSON.stringify({ event, ts: Date.now() }));
    }
  } catch (err) {
    console.error('Broadcast send error', err);
  }
};

export const subscribe = (handler: (event: ChannelEvent) => void) => {
  let bc: any = null;
  const storageHandler = (e: StorageEvent) => {
    if (e.key === 'lhb-pos-event' && e.newValue) {
      try {
        const { event } = JSON.parse(e.newValue);
        handler(event);
      } catch (err) {
        // ignore
      }
    }
  };

  if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    bc = new (window as any).BroadcastChannel(channelName);
    bc.onmessage = (msg: any) => {
      try {
        handler(msg.data as ChannelEvent);
      } catch (err) {
        // ignore
      }
    };
  } else if (typeof window !== 'undefined') {
    (window as any).addEventListener('storage', storageHandler);
  }

  return () => {
    if (bc) {
      bc.close();
    } else if (typeof window !== 'undefined') {
      (window as any).removeEventListener('storage', storageHandler);
    }
  };
};
