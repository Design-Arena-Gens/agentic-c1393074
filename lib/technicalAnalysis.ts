import { CandleData, SupportResistanceLevel, RSIConfig } from './types';

export class TechnicalAnalysis {
  calculateRSI(data: CandleData[], config: RSIConfig): number[] {
    const { period } = config;
    const rsi: number[] = [];

    if (data.length < period + 1) return rsi;

    let gains = 0;
    let losses = 0;

    // Calculate initial average gain/loss
    for (let i = 1; i <= period; i++) {
      const change = data[i].close - data[i - 1].close;
      if (change > 0) gains += change;
      else losses += Math.abs(change);
    }

    let avgGain = gains / period;
    let avgLoss = losses / period;

    rsi.push(avgLoss === 0 ? 100 : 100 - (100 / (1 + avgGain / avgLoss)));

    // Calculate RSI for remaining data
    for (let i = period + 1; i < data.length; i++) {
      const change = data[i].close - data[i - 1].close;
      const gain = change > 0 ? change : 0;
      const loss = change < 0 ? Math.abs(change) : 0;

      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;

      rsi.push(avgLoss === 0 ? 100 : 100 - (100 / (1 + avgGain / avgLoss)));
    }

    return rsi;
  }

  findSupportResistance(data: CandleData[], lookback: number = 50): SupportResistanceLevel[] {
    const levels: SupportResistanceLevel[] = [];
    const recentData = data.slice(-lookback);

    // Find swing highs and lows
    for (let i = 2; i < recentData.length - 2; i++) {
      const current = recentData[i];

      // Check for swing high
      if (
        current.high > recentData[i - 1].high &&
        current.high > recentData[i - 2].high &&
        current.high > recentData[i + 1].high &&
        current.high > recentData[i + 2].high
      ) {
        this.addOrUpdateLevel(levels, current.high, 'resistance', current.volume);
      }

      // Check for swing low
      if (
        current.low < recentData[i - 1].low &&
        current.low < recentData[i - 2].low &&
        current.low < recentData[i + 1].low &&
        current.low < recentData[i + 2].low
      ) {
        this.addOrUpdateLevel(levels, current.low, 'support', current.volume);
      }
    }

    // Find volume clusters
    const volumeClusters = this.findVolumeNodes(recentData);
    volumeClusters.forEach(cluster => {
      this.addOrUpdateLevel(levels, cluster.price, cluster.type, cluster.volume);
    });

    // Sort by strength
    return levels.sort((a, b) => b.strength - a.strength).slice(0, 10);
  }

  private addOrUpdateLevel(
    levels: SupportResistanceLevel[],
    price: number,
    type: 'support' | 'resistance',
    volume: number
  ) {
    const threshold = price * 0.002; // 0.2% tolerance
    const existing = levels.find(l => Math.abs(l.price - price) < threshold);

    if (existing) {
      existing.touches++;
      existing.strength += 1;
      existing.volumeCluster += volume;
    } else {
      levels.push({
        price,
        type,
        strength: 1,
        touches: 1,
        volumeCluster: volume,
      });
    }
  }

  private findVolumeNodes(data: CandleData[]): Array<{ price: number; volume: number; type: 'support' | 'resistance' }> {
    const priceVolume: Map<number, number> = new Map();

    // Bucket prices and sum volumes
    data.forEach(candle => {
      const bucket = Math.round(candle.close / 10) * 10; // Round to nearest 10
      priceVolume.set(bucket, (priceVolume.get(bucket) || 0) + candle.volume);
    });

    const sorted = Array.from(priceVolume.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const currentPrice = data[data.length - 1].close;

    return sorted.map(([price, volume]) => ({
      price,
      volume,
      type: price > currentPrice ? 'resistance' as const : 'support' as const,
    }));
  }

  calculateEMA(data: number[], period: number): number[] {
    const ema: number[] = [];
    const multiplier = 2 / (period + 1);

    ema[0] = data[0];

    for (let i = 1; i < data.length; i++) {
      ema[i] = (data[i] - ema[i - 1]) * multiplier + ema[i - 1];
    }

    return ema;
  }

  detectTrend(data: CandleData[], period: number = 20): 'bullish' | 'bearish' | 'neutral' {
    if (data.length < period) return 'neutral';

    const closes = data.map(d => d.close);
    const ema = this.calculateEMA(closes, period);
    const currentPrice = closes[closes.length - 1];
    const currentEMA = ema[ema.length - 1];
    const prevEMA = ema[ema.length - 2];

    const priceAboveEMA = currentPrice > currentEMA;
    const emaRising = currentEMA > prevEMA;

    if (priceAboveEMA && emaRising) return 'bullish';
    if (!priceAboveEMA && !emaRising) return 'bearish';
    return 'neutral';
  }

  calculateVolatility(data: CandleData[], period: number = 20): number {
    if (data.length < period) return 0;

    const recentData = data.slice(-period);
    const returns = recentData.slice(1).map((candle, i) =>
      Math.log(candle.close / recentData[i].close)
    );

    const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
    const variance = returns.reduce((sum, ret) => sum + Math.pow(ret - mean, 2), 0) / returns.length;

    return Math.sqrt(variance) * Math.sqrt(365) * 100; // Annualized volatility
  }

  findDivergence(prices: number[], rsi: number[]): 'bullish' | 'bearish' | null {
    if (prices.length < 20 || rsi.length < 20) return null;

    const recentPrices = prices.slice(-20);
    const recentRSI = rsi.slice(-20);

    // Bullish divergence: price makes lower low, RSI makes higher low
    const priceLow1 = Math.min(...recentPrices.slice(0, 10));
    const priceLow2 = Math.min(...recentPrices.slice(10));
    const rsiLow1 = Math.min(...recentRSI.slice(0, 10));
    const rsiLow2 = Math.min(...recentRSI.slice(10));

    if (priceLow2 < priceLow1 && rsiLow2 > rsiLow1) return 'bullish';

    // Bearish divergence: price makes higher high, RSI makes lower high
    const priceHigh1 = Math.max(...recentPrices.slice(0, 10));
    const priceHigh2 = Math.max(...recentPrices.slice(10));
    const rsiHigh1 = Math.max(...recentRSI.slice(0, 10));
    const rsiHigh2 = Math.max(...recentRSI.slice(10));

    if (priceHigh2 > priceHigh1 && rsiHigh2 < rsiHigh1) return 'bearish';

    return null;
  }
}

export const technicalAnalysis = new TechnicalAnalysis();
