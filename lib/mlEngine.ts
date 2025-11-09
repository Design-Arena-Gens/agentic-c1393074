import * as tf from '@tensorflow/tfjs';
import { CandleData, MLPrediction } from './types';

export class MLEngine {
  private model: tf.LayersModel | null = null;
  private trainingHistory: Array<{ input: number[]; output: number }> = [];
  private maxHistorySize = 1000;
  private isTraining = false;

  async initialize() {
    // Create a simple neural network for price prediction
    this.model = tf.sequential({
      layers: [
        tf.layers.dense({ inputShape: [15], units: 64, activation: 'relu' }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({ units: 32, activation: 'relu' }),
        tf.layers.dropout({ rate: 0.2 }),
        tf.layers.dense({ units: 16, activation: 'relu' }),
        tf.layers.dense({ units: 1, activation: 'tanh' }), // Output: -1 to 1
      ],
    });

    this.model.compile({
      optimizer: tf.train.adam(0.001),
      loss: 'meanSquaredError',
      metrics: ['accuracy'],
    });
  }

  async predict(data: CandleData[], rsi: number[], marketData: any): Promise<MLPrediction> {
    if (!this.model) {
      await this.initialize();
    }

    const features = this.extractFeatures(data, rsi, marketData);
    const input = tf.tensor2d([features]);

    const prediction = this.model!.predict(input) as tf.Tensor;
    const value = (await prediction.data())[0];

    input.dispose();
    prediction.dispose();

    const currentPrice = data[data.length - 1].close;
    const direction = value > 0.1 ? 'up' : value < -0.1 ? 'down' : 'neutral';
    const confidence = Math.abs(value) * 100;

    return {
      direction,
      confidence,
      targetPrice: currentPrice * (1 + value * 0.02), // 2% max movement
      timestamp: Date.now(),
    };
  }

  async learn(data: CandleData[], rsi: number[], marketData: any, actualOutcome: number) {
    const features = this.extractFeatures(data, rsi, marketData);

    // Add to training history
    this.trainingHistory.push({
      input: features,
      output: actualOutcome, // -1 for down, 0 for neutral, 1 for up
    });

    // Keep only recent history
    if (this.trainingHistory.length > this.maxHistorySize) {
      this.trainingHistory = this.trainingHistory.slice(-this.maxHistorySize);
    }

    // Retrain periodically
    if (this.trainingHistory.length >= 100 && this.trainingHistory.length % 50 === 0 && !this.isTraining) {
      await this.retrain();
    }
  }

  private async retrain() {
    if (!this.model || this.isTraining) return;

    this.isTraining = true;

    try {
      const inputs = this.trainingHistory.map(h => h.input);
      const outputs = this.trainingHistory.map(h => h.output);

      const xs = tf.tensor2d(inputs);
      const ys = tf.tensor2d(outputs, [outputs.length, 1]);

      await this.model.fit(xs, ys, {
        epochs: 10,
        batchSize: 32,
        shuffle: true,
        verbose: 0,
      });

      xs.dispose();
      ys.dispose();

      console.log('Model retrained with', this.trainingHistory.length, 'samples');
    } catch (error) {
      console.error('Error retraining model:', error);
    } finally {
      this.isTraining = false;
    }
  }

  private extractFeatures(data: CandleData[], rsi: number[], marketData: any): number[] {
    const recentData = data.slice(-20);
    const currentPrice = recentData[recentData.length - 1].close;
    const currentRSI = rsi[rsi.length - 1] || 50;

    // Normalize features
    return [
      // Price momentum
      (recentData[recentData.length - 1].close - recentData[0].close) / recentData[0].close,

      // Short-term momentum
      (recentData[recentData.length - 1].close - recentData[recentData.length - 5].close) / recentData[recentData.length - 5].close,

      // Volume trend
      recentData.slice(-5).reduce((sum, d) => sum + d.volume, 0) /
      recentData.slice(0, 5).reduce((sum, d) => sum + d.volume, 0) - 1,

      // RSI normalized
      (currentRSI - 50) / 50,

      // Price position in range
      (currentPrice - Math.min(...recentData.map(d => d.low))) /
      (Math.max(...recentData.map(d => d.high)) - Math.min(...recentData.map(d => d.low))),

      // Volatility
      this.calculateStdDev(recentData.map(d => d.close)) / currentPrice,

      // Market sentiment
      (marketData.sentiment - 50) / 50,

      // Dominance
      (marketData.dominance - 15) / 15,

      // 24h change
      marketData.priceChange24h / 10,

      // Candle patterns
      this.detectBullishCandle(recentData[recentData.length - 1]) ? 1 : -1,

      // Trend strength
      this.calculateTrendStrength(recentData),

      // Higher highs/lower lows
      recentData[recentData.length - 1].high > recentData[recentData.length - 2].high ? 1 : -1,
      recentData[recentData.length - 1].low > recentData[recentData.length - 2].low ? 1 : -1,

      // Body size ratio
      Math.abs(recentData[recentData.length - 1].close - recentData[recentData.length - 1].open) /
      (recentData[recentData.length - 1].high - recentData[recentData.length - 1].low),

      // Volume spike
      recentData[recentData.length - 1].volume /
      (recentData.slice(-10, -1).reduce((sum, d) => sum + d.volume, 0) / 9) - 1,
    ];
  }

  private calculateStdDev(values: number[]): number {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    return Math.sqrt(variance);
  }

  private detectBullishCandle(candle: CandleData): boolean {
    const body = Math.abs(candle.close - candle.open);
    const range = candle.high - candle.low;
    return candle.close > candle.open && body / range > 0.6;
  }

  private calculateTrendStrength(data: CandleData[]): number {
    let upCount = 0;
    for (let i = 1; i < data.length; i++) {
      if (data[i].close > data[i - 1].close) upCount++;
    }
    return (upCount / (data.length - 1)) * 2 - 1; // Normalize to -1 to 1
  }

  getTrainingStats() {
    return {
      samplesCollected: this.trainingHistory.length,
      isTraining: this.isTraining,
      modelInitialized: this.model !== null,
    };
  }
}

export const mlEngine = new MLEngine();
