'use client';

import { TimeframeAnalysis } from '@/lib/types';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface TimeframePanelProps {
  timeframes: string[];
  activeTimeframe: string;
  onTimeframeChange: (timeframe: string) => void;
  analyses: TimeframeAnalysis[];
}

export default function TimeframePanel({
  timeframes,
  activeTimeframe,
  onTimeframeChange,
  analyses,
}: TimeframePanelProps) {
  const getAnalysisForTimeframe = (timeframe: string) => {
    return analyses.find((a) => a.timeframe === timeframe);
  };

  const getTrendIcon = (trend: 'bullish' | 'bearish' | 'neutral') => {
    switch (trend) {
      case 'bullish':
        return <TrendingUp size={16} className="text-green-400" />;
      case 'bearish':
        return <TrendingDown size={16} className="text-red-400" />;
      default:
        return <Minus size={16} className="text-gray-400" />;
    }
  };

  const getTrendColor = (trend: 'bullish' | 'bearish' | 'neutral') => {
    switch (trend) {
      case 'bullish':
        return 'border-green-600 bg-green-900/20';
      case 'bearish':
        return 'border-red-600 bg-red-900/20';
      default:
        return 'border-gray-600 bg-gray-800';
    }
  };

  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <h3 className="text-lg font-semibold mb-4">Multi-Timeframe Analysis</h3>

      <div className="grid grid-cols-6 gap-3">
        {timeframes.map((timeframe) => {
          const analysis = getAnalysisForTimeframe(timeframe);
          const isActive = timeframe === activeTimeframe;

          return (
            <button
              key={timeframe}
              onClick={() => onTimeframeChange(timeframe)}
              className={`relative border-2 rounded-lg p-3 transition-all ${
                isActive
                  ? 'border-blue-500 bg-blue-900/30 ring-2 ring-blue-500/50'
                  : analysis
                  ? getTrendColor(analysis.trend)
                  : 'border-gray-700 bg-gray-800'
              } hover:scale-105`}
            >
              <div className="text-center">
                <div className="font-semibold mb-2">{timeframe}</div>

                {analysis && (
                  <>
                    <div className="flex items-center justify-center mb-2">
                      {getTrendIcon(analysis.trend)}
                    </div>

                    <div className="text-xs space-y-1">
                      <div className="text-gray-400">
                        RSI:{' '}
                        <span
                          className={`font-semibold ${
                            analysis.rsi > 70
                              ? 'text-red-400'
                              : analysis.rsi < 30
                              ? 'text-green-400'
                              : 'text-gray-300'
                          }`}
                        >
                          {analysis.rsi.toFixed(0)}
                        </span>
                      </div>

                      <div className="text-gray-400">
                        Conf:{' '}
                        <span className="font-semibold text-gray-300">
                          {analysis.confidence.toFixed(0)}%
                        </span>
                      </div>
                    </div>

                    {(analysis.support || analysis.resistance) && (
                      <div className="mt-2 pt-2 border-t border-gray-700 text-xs">
                        {analysis.support && (
                          <div className="text-green-400 truncate" title={`Support: $${analysis.support.toFixed(2)}`}>
                            S: ${analysis.support.toFixed(0)}
                          </div>
                        )}
                        {analysis.resistance && (
                          <div className="text-red-400 truncate" title={`Resistance: $${analysis.resistance.toFixed(2)}`}>
                            R: ${analysis.resistance.toFixed(0)}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {!analysis && (
                  <div className="text-xs text-gray-500">Loading...</div>
                )}
              </div>

              {isActive && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full animate-pulse" />
              )}
            </button>
          );
        })}
      </div>

      {/* Confluence Summary */}
      {analyses.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-800">
          <div className="text-sm text-gray-400 mb-2">Timeframe Confluence:</div>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-green-900/20 border border-green-800 rounded p-2 text-center">
              <div className="text-xs text-gray-400 mb-1">Bullish</div>
              <div className="text-lg font-semibold text-green-400">
                {analyses.filter((a) => a.trend === 'bullish').length}
              </div>
            </div>
            <div className="bg-gray-800 border border-gray-700 rounded p-2 text-center">
              <div className="text-xs text-gray-400 mb-1">Neutral</div>
              <div className="text-lg font-semibold text-gray-400">
                {analyses.filter((a) => a.trend === 'neutral').length}
              </div>
            </div>
            <div className="bg-red-900/20 border border-red-800 rounded p-2 text-center">
              <div className="text-xs text-gray-400 mb-1">Bearish</div>
              <div className="text-lg font-semibold text-red-400">
                {analyses.filter((a) => a.trend === 'bearish').length}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
