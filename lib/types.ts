export interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface SupportResistanceLevel {
  price: number;
  strength: number;
  type: 'support' | 'resistance';
  touches: number;
  volumeCluster: number;
}

export interface RSIConfig {
  period: number;
  overbought: number;
  oversold: number;
  smoothing: number;
}

export interface TradingSignal {
  id: string;
  timestamp: number;
  type: 'BUY' | 'SELL';
  price: number;
  confidence: number;
  timeframe: string;
  reasons: string[];
  rsi: number;
  priceLevel: 'support' | 'resistance' | 'neutral';
}

export interface MarketSentiment {
  btcCorrelation: number;
  ethDominance: number;
  volatility: number;
  newsScore: number;
  fearGreedIndex: number;
  trend: 'bullish' | 'bearish' | 'neutral';
}

export interface TimeframeAnalysis {
  timeframe: string;
  trend: 'bullish' | 'bearish' | 'neutral';
  rsi: number;
  support: number | null;
  resistance: number | null;
  confidence: number;
}

export interface MLPrediction {
  direction: 'up' | 'down' | 'neutral';
  confidence: number;
  targetPrice: number;
  timestamp: number;
}

export interface AlertCondition {
  id: string;
  type: 'price' | 'rsi' | 'signal';
  condition: string;
  value: number;
  enabled: boolean;
}
