'use client';

import { MarketSentiment } from '@/lib/types';
import { Activity, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MarketSentimentPanelProps {
  sentiment: MarketSentiment;
  currentPrice: number;
}

export default function MarketSentimentPanel({ sentiment, currentPrice }: MarketSentimentPanelProps) {
  const getTrendIcon = () => {
    switch (sentiment.trend) {
      case 'bullish':
        return <TrendingUp className="text-green-400" size={20} />;
      case 'bearish':
        return <TrendingDown className="text-red-400" size={20} />;
      default:
        return <Minus className="text-gray-400" size={20} />;
    }
  };

  const getTrendColor = () => {
    switch (sentiment.trend) {
      case 'bullish':
        return 'text-green-400';
      case 'bearish':
        return 'text-red-400';
      default:
        return 'text-gray-400';
    }
  };

  const getGaugeColor = (value: number) => {
    if (value >= 70) return 'bg-green-500';
    if (value >= 50) return 'bg-yellow-500';
    if (value >= 30) return 'bg-orange-500';
    return 'bg-red-500';
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <Activity size={20} />
        Market Sentiment
      </h3>

      <div className="space-y-4">
        {/* Current Price */}
        <div className="bg-gray-800 rounded-lg p-4">
          <div className="text-gray-400 text-sm mb-1">ETH/USDT</div>
          <div className="text-2xl font-bold">${currentPrice.toFixed(2)}</div>
          <div className={`flex items-center gap-2 mt-2 ${getTrendColor()}`}>
            {getTrendIcon()}
            <span className="text-sm font-semibold capitalize">{sentiment.trend}</span>
          </div>
        </div>

        {/* BTC Correlation */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-400">BTC Correlation</span>
            <span className="text-sm font-semibold">{(sentiment.btcCorrelation * 100).toFixed(0)}%</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full"
              style={{ width: `${Math.abs(sentiment.btcCorrelation) * 100}%` }}
            />
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {Math.abs(sentiment.btcCorrelation) > 0.7 ? 'Strong' : 'Moderate'} correlation
          </div>
        </div>

        {/* ETH Dominance */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-400">ETH Dominance</span>
            <span className="text-sm font-semibold">{sentiment.ethDominance.toFixed(2)}%</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div
              className="bg-purple-500 h-2 rounded-full"
              style={{ width: `${(sentiment.ethDominance / 25) * 100}%` }}
            />
          </div>
        </div>

        {/* Volatility */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-400">Volatility</span>
            <span className="text-sm font-semibold">{sentiment.volatility.toFixed(0)}%</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div
              className={`h-2 rounded-full ${getGaugeColor(sentiment.volatility)}`}
              style={{ width: `${sentiment.volatility}%` }}
            />
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {sentiment.volatility > 70 ? 'High' : sentiment.volatility > 40 ? 'Medium' : 'Low'} volatility
          </div>
        </div>

        {/* News Score */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-400">News Sentiment</span>
            <span className="text-sm font-semibold">{sentiment.newsScore.toFixed(0)}%</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div
              className={`h-2 rounded-full ${getGaugeColor(sentiment.newsScore)}`}
              style={{ width: `${sentiment.newsScore}%` }}
            />
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {sentiment.newsScore > 60 ? 'Positive' : sentiment.newsScore > 40 ? 'Neutral' : 'Negative'}
          </div>
        </div>

        {/* Fear & Greed */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm text-gray-400">Fear & Greed</span>
            <span className="text-sm font-semibold">{sentiment.fearGreedIndex.toFixed(0)}</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2">
            <div
              className={`h-2 rounded-full ${getGaugeColor(sentiment.fearGreedIndex)}`}
              style={{ width: `${sentiment.fearGreedIndex}%` }}
            />
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {sentiment.fearGreedIndex > 75
              ? 'Extreme Greed'
              : sentiment.fearGreedIndex > 55
              ? 'Greed'
              : sentiment.fearGreedIndex > 45
              ? 'Neutral'
              : sentiment.fearGreedIndex > 25
              ? 'Fear'
              : 'Extreme Fear'}
          </div>
        </div>

        {/* Summary */}
        <div className="bg-gray-800 rounded-lg p-3 mt-4">
          <div className="text-xs text-gray-400 mb-2">Market Summary</div>
          <div className="text-sm space-y-1">
            {sentiment.trend === 'bullish' && (
              <p className="text-green-400">
                • Bullish momentum with positive indicators
              </p>
            )}
            {sentiment.trend === 'bearish' && (
              <p className="text-red-400">
                • Bearish pressure with negative sentiment
              </p>
            )}
            {sentiment.volatility > 70 && (
              <p className="text-orange-400">
                • High volatility - exercise caution
              </p>
            )}
            {Math.abs(sentiment.btcCorrelation) > 0.7 && (
              <p className="text-blue-400">
                • Strong BTC correlation detected
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
