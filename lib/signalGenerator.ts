import { CandleData, TradingSignal, TimeframeAnalysis, RSIConfig, SupportResistanceLevel, MarketSentiment } from './types';
import { technicalAnalysis } from './technicalAnalysis';
import { mlEngine } from './mlEngine';

export class SignalGenerator {
  async generateSignal(
    timeframeData: Map<string, CandleData[]>,
    rsiConfig: RSIConfig,
    currentPrice: number,
    marketSentiment: MarketSentiment
  ): Promise<TradingSignal | null> {
    // Analyze all timeframes
    const timeframeAnalyses: TimeframeAnalysis[] = [];

    for (const [timeframe, data] of timeframeData.entries()) {
      const analysis = this.analyzeTimeframe(timeframe, data, rsiConfig);
      timeframeAnalyses.push(analysis);
    }

    // Check for multi-timeframe confluence
    const signal = this.detectConfluence(timeframeAnalyses, currentPrice, marketSentiment);

    if (signal) {
      // Get ML prediction
      const primaryData = timeframeData.get('1h') || [];
      const rsiValues = technicalAnalysis.calculateRSI(primaryData, rsiConfig);
      const marketData = {
        sentiment: marketSentiment.newsScore,
        dominance: marketSentiment.ethDominance,
        priceChange24h: 0,
      };

      const mlPrediction = await mlEngine.predict(primaryData, rsiValues, marketData);

      // Adjust confidence based on ML prediction
      if (
        (signal.type === 'BUY' && mlPrediction.direction === 'up') ||
        (signal.type === 'SELL' && mlPrediction.direction === 'down')
      ) {
        signal.confidence = Math.min(
          100,
          signal.confidence + mlPrediction.confidence * 0.3
        );
        signal.reasons.push(`ML model agrees (${mlPrediction.confidence.toFixed(1)}% confidence)`);
      } else if (mlPrediction.direction !== 'neutral') {
        signal.confidence = Math.max(
          30,
          signal.confidence - mlPrediction.confidence * 0.2
        );
        signal.reasons.push(`ML model shows caution`);
      }
    }

    return signal;
  }

  private analyzeTimeframe(
    timeframe: string,
    data: CandleData[],
    rsiConfig: RSIConfig
  ): TimeframeAnalysis {
    const rsiValues = technicalAnalysis.calculateRSI(data, rsiConfig);
    const currentRSI = rsiValues[rsiValues.length - 1] || 50;
    const trend = technicalAnalysis.detectTrend(data);
    const levels = technicalAnalysis.findSupportResistance(data);

    const currentPrice = data[data.length - 1].close;
    const support = levels.find(l => l.type === 'support' && l.price < currentPrice);
    const resistance = levels.find(l => l.type === 'resistance' && l.price > currentPrice);

    // Calculate confidence based on trend strength and RSI
    let confidence = 50;
    if (trend !== 'neutral') confidence += 20;
    if (currentRSI < rsiConfig.oversold || currentRSI > rsiConfig.overbought) {
      confidence += 15;
    }

    return {
      timeframe,
      trend,
      rsi: currentRSI,
      support: support?.price || null,
      resistance: resistance?.price || null,
      confidence,
    };
  }

  private detectConfluence(
    analyses: TimeframeAnalysis[],
    currentPrice: number,
    sentiment: MarketSentiment
  ): TradingSignal | null {
    const reasons: string[] = [];
    let buyScore = 0;
    let sellScore = 0;

    // Check RSI confluence
    const oversoldCount = analyses.filter(a => a.rsi < 30).length;
    const overboughtCount = analyses.filter(a => a.rsi > 70).length;

    if (oversoldCount >= 2) {
      buyScore += 25;
      reasons.push(`RSI oversold on ${oversoldCount} timeframes`);
    }

    if (overboughtCount >= 2) {
      sellScore += 25;
      reasons.push(`RSI overbought on ${overboughtCount} timeframes`);
    }

    // Check trend confluence
    const bullishCount = analyses.filter(a => a.trend === 'bullish').length;
    const bearishCount = analyses.filter(a => a.trend === 'bearish').length;

    if (bullishCount >= 3) {
      buyScore += 20;
      reasons.push(`Bullish trend on ${bullishCount} timeframes`);
    }

    if (bearishCount >= 3) {
      sellScore += 20;
      reasons.push(`Bearish trend on ${bearishCount} timeframes`);
    }

    // Check support/resistance levels
    const nearSupport = analyses.some(
      a => a.support && Math.abs(currentPrice - a.support) / currentPrice < 0.01
    );
    const nearResistance = analyses.some(
      a => a.resistance && Math.abs(currentPrice - a.resistance) / currentPrice < 0.01
    );

    if (nearSupport) {
      buyScore += 15;
      reasons.push('Price near strong support');
    }

    if (nearResistance) {
      sellScore += 15;
      reasons.push('Price near strong resistance');
    }

    // Market sentiment
    if (sentiment.trend === 'bullish' && sentiment.fearGreedIndex > 60) {
      buyScore += 10;
      reasons.push('Positive market sentiment');
    }

    if (sentiment.trend === 'bearish' && sentiment.fearGreedIndex < 40) {
      sellScore += 10;
      reasons.push('Negative market sentiment');
    }

    // BTC correlation
    if (Math.abs(sentiment.btcCorrelation) > 0.7) {
      if (sentiment.btcCorrelation > 0 && sentiment.trend === 'bullish') {
        buyScore += 10;
        reasons.push('Strong positive BTC correlation');
      } else if (sentiment.btcCorrelation > 0 && sentiment.trend === 'bearish') {
        sellScore += 10;
        reasons.push('Strong positive BTC correlation');
      }
    }

    // Volatility check
    if (sentiment.volatility > 80) {
      const warningAdded = reasons.push('High volatility detected - exercise caution');
      buyScore *= 0.8;
      sellScore *= 0.8;
    }

    // Generate signal if score is high enough
    const threshold = 50;

    if (buyScore > threshold && buyScore > sellScore) {
      const primaryAnalysis = analyses.find(a => a.timeframe === '1h') || analyses[0];

      return {
        id: `BUY_${Date.now()}`,
        timestamp: Date.now(),
        type: 'BUY',
        price: currentPrice,
        confidence: Math.min(100, buyScore),
        timeframe: primaryAnalysis.timeframe,
        reasons,
        rsi: primaryAnalysis.rsi,
        priceLevel: nearSupport ? 'support' : 'neutral',
      };
    }

    if (sellScore > threshold && sellScore > buyScore) {
      const primaryAnalysis = analyses.find(a => a.timeframe === '1h') || analyses[0];

      return {
        id: `SELL_${Date.now()}`,
        timestamp: Date.now(),
        type: 'SELL',
        price: currentPrice,
        confidence: Math.min(100, sellScore),
        timeframe: primaryAnalysis.timeframe,
        reasons,
        rsi: primaryAnalysis.rsi,
        priceLevel: nearResistance ? 'resistance' : 'neutral',
      };
    }

    return null;
  }

  async provideFeedback(
    signal: TradingSignal,
    actualOutcome: 'profit' | 'loss' | 'neutral',
    data: CandleData[],
    rsi: number[]
  ) {
    // Convert outcome to numeric value for ML
    const outcomeValue = actualOutcome === 'profit' ? 1 : actualOutcome === 'loss' ? -1 : 0;

    // Adjust based on signal type
    const adjustedOutcome = signal.type === 'BUY' ? outcomeValue : -outcomeValue;

    const marketData = {
      sentiment: 50,
      dominance: 18,
      priceChange24h: 0,
    };

    await mlEngine.learn(data, rsi, marketData, adjustedOutcome);

    console.log(`Feedback recorded: Signal ${signal.type} resulted in ${actualOutcome}`);
  }
}

export const signalGenerator = new SignalGenerator();
