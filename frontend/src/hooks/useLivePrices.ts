import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface PriceData {
  price: number;
  ts: number;
  previousClose?: number;
  change24h?: number;
  currency?: string;
}

interface LivePrices {
  [key: string]: PriceData;
}

export const useLivePrices = () => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [livePrices, setLivePrices] = useState<LivePrices>({});
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Connect to the backend socket
    const newSocket = io('http://localhost:4000', {
      transports: ['websocket'],
    });

    newSocket.on('connect', () => {
      console.log('🔌 Connected to live price updates');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('🔌 Disconnected from live price updates');
      setIsConnected(false);
    });

    newSocket.on('prices:update', (data: LivePrices) => {
      console.log('📈 Live price update received:', data);
      setLivePrices(prev => ({
        ...prev,
        ...data
      }));
    });

    newSocket.on('holdings:update', (data: any) => {
      console.log('💼 Holdings update received:', data);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  const getLivePrice = (symbol: string, assetType: string = 'auto'): PriceData | null => {
    const key = `${symbol}::${assetType}`;
    return livePrices[key] || null;
  };

  const getAllLivePrices = (): LivePrices => {
    return livePrices;
  };

  return {
    socket,
    livePrices,
    isConnected,
    getLivePrice,
    getAllLivePrices,
  };
};
