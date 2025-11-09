import axios from 'axios';
import { CandleData } from './types';

const BINANCE_API = 'https://api.binance.com/api/v3';
const COINGECKO_API = 'https://api.coingecko.com/api/v3';

export class DataService {
  private cache: Map<string, { data: any; timestamp: number }> = new Map();
  private readonly CACHE_DURATION = 10000; // 10 seconds

  async fetchETHCandles(timeframe: string, limit: number = 500): Promise<CandleData[]> {
    try {
      const interval = this.convertTimeframe(timeframe);
      const response = await axios.get(`${BINANCE_API}/klines`, {
        params: {
          symbol: 'ETHUSDT',
          interval,
          limit,
        },
      });

      return response.data.map((candle: any[]) => ({
        time: candle[0] / 1000,
        open: parseFloat(candle[1]),
        high: parseFloat(candle[2]),
        low: parseFloat(candle[3]),
        close: parseFloat(candle[4]),
        volume: parseFloat(candle[5]),
      }));
    } catch (error) {
      console.error('Error fetching ETH candles:', error);
      return this.generateMockData(timeframe, limit);
    }
  }

  async fetchBTCPrice(): Promise<number> {
    try {
      const response = await axios.get(`${BINANCE_API}/ticker/price`, {
        params: { symbol: 'BTCUSDT' },
      });
      return parseFloat(response.data.price);
    } catch (error) {
      console.error('Error fetching BTC price:', error);
      return 45000;
    }
  }

  async fetchMarketData(): Promise<any> {
    const cacheKey = 'market_data';
    const cached = this.cache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    try {
      const response = await axios.get(`${COINGECKO_API}/coins/ethereum`, {
        params: {
          localization: false,
          tickers: false,
          community_data: false,
          developer_data: false,
        },
      });

      const data = {
        dominance: response.data.market_data?.market_cap_percentage?.eth || 18,
        sentiment: response.data.sentiment_votes_up_percentage || 50,
        volume24h: response.data.market_data?.total_volume?.usd || 0,
        priceChange24h: response.data.market_data?.price_change_percentage_24h || 0,
      };

      this.cache.set(cacheKey, { data, timestamp: Date.now() });
      return data;
    } catch (error) {
      console.error('Error fetching market data:', error);
      return {
        dominance: 18,
        sentiment: 50,
        volume24h: 15000000000,
        priceChange24h: 2.5,
      };
    }
  }

  async fetchCurrentPrice(): Promise<number> {
    try {
      const response = await axios.get(`${BINANCE_API}/ticker/price`, {
        params: { symbol: 'ETHUSDT' },
      });
      return parseFloat(response.data.price);
    } catch (error) {
      console.error('Error fetching current price:', error);
      return 3200;
    }
  }

  private convertTimeframe(timeframe: string): string {
    const map: Record<string, string> = {
      '1m': '1m',
      '5m': '5m',
      '15m': '15m',
      '1h': '1h',
      '4h': '4h',
      '1D': '1d',
    };
    return map[timeframe] || '1h';
  }

  private generateMockData(timeframe: string, limit: number): CandleData[] {
    const data: CandleData[] = [];
    const now = Date.now();
    const interval = this.getIntervalMs(timeframe);
    let price = 3200;

    for (let i = limit - 1; i >= 0; i--) {
      const open = price;
      const change = (Math.random() - 0.5) * 100;
      const close = open + change;
      const high = Math.max(open, close) + Math.random() * 30;
      const low = Math.min(open, close) - Math.random() * 30;

      data.push({
        time: (now - i * interval) / 1000,
        open,
        high,
        low,
        close,
        volume: Math.random() * 5000 + 1000,
      });

      price = close;
    }

    return data;
  }

  private getIntervalMs(timeframe: string): number {
    const map: Record<string, number> = {
      '1m': 60 * 1000,
      '5m': 5 * 60 * 1000,
      '15m': 15 * 60 * 1000,
      '1h': 60 * 60 * 1000,
      '4h': 4 * 60 * 60 * 1000,
      '1D': 24 * 60 * 60 * 1000,
    };
    return map[timeframe] || 60 * 60 * 1000;
  }
}

export const dataService = new DataService();
