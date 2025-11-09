'use client';

import { TradingSignal } from '@/lib/types';
import { TrendingUp, TrendingDown, ThumbsUp, ThumbsDown, Minus } from 'lucide-react';
import { format } from 'date-fns';

interface SignalPanelProps {
  signals: TradingSignal[];
  onFeedback: (signalId: string, outcome: 'profit' | 'loss' | 'neutral') => void;
}

export default function SignalPanel({ signals, onFeedback }: SignalPanelProps) {
  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <h3 className="text-lg font-semibold mb-4">Trading Signals</h3>

      <div className="space-y-3 max-h-[600px] overflow-y-auto">
        {signals.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <p className="mb-2">No signals yet</p>
            <p className="text-sm">Enable auto-trading to generate signals</p>
          </div>
        ) : (
          signals.map((signal) => (
            <div
              key={signal.id}
              className={`border rounded-lg p-4 ${
                signal.type === 'BUY'
                  ? 'bg-green-900/20 border-green-800'
                  : 'bg-red-900/20 border-red-800'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  {signal.type === 'BUY' ? (
                    <TrendingUp className="text-green-400" size={24} />
                  ) : (
                    <TrendingDown className="text-red-400" size={24} />
                  )}
                  <div>
                    <div
                      className={`font-bold text-lg ${
                        signal.type === 'BUY' ? 'text-green-400' : 'text-red-400'
                      }`}
                    >
                      {signal.type}
                    </div>
                    <div className="text-xs text-gray-400">
                      {format(new Date(signal.timestamp), 'MMM dd, HH:mm:ss')}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-lg font-semibold">
                    ${signal.price.toFixed(2)}
                  </div>
                  <div className="text-xs text-gray-400">{signal.timeframe}</div>
                </div>
              </div>

              <div className="mb-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-gray-400">Confidence</span>
                  <span className="text-sm font-semibold">
                    {signal.confidence.toFixed(1)}%
                  </span>
                </div>
                <div className="w-full bg-gray-800 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      signal.confidence > 70
                        ? 'bg-green-500'
                        : signal.confidence > 50
                        ? 'bg-yellow-500'
                        : 'bg-orange-500'
                    }`}
                    style={{ width: `${signal.confidence}%` }}
                  />
                </div>
              </div>

              <div className="mb-3">
                <div className="text-xs text-gray-400 mb-1">RSI: {signal.rsi.toFixed(2)}</div>
                <div className="text-xs text-gray-400">
                  Level: <span className="capitalize">{signal.priceLevel}</span>
                </div>
              </div>

              <div className="mb-3">
                <div className="text-xs text-gray-400 mb-1">Reasons:</div>
                <ul className="space-y-1">
                  {signal.reasons.map((reason, idx) => (
                    <li key={idx} className="text-xs text-gray-300 flex items-start gap-1">
                      <span className="text-gray-600">•</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-gray-700 pt-3">
                <div className="text-xs text-gray-400 mb-2">Provide Feedback (ML Learning):</div>
                <div className="flex gap-2">
                  <button
                    onClick={() => onFeedback(signal.id, 'profit')}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded text-xs flex items-center justify-center gap-1"
                  >
                    <ThumbsUp size={14} />
                    Profit
                  </button>
                  <button
                    onClick={() => onFeedback(signal.id, 'neutral')}
                    className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-3 py-2 rounded text-xs flex items-center justify-center gap-1"
                  >
                    <Minus size={14} />
                    Neutral
                  </button>
                  <button
                    onClick={() => onFeedback(signal.id, 'loss')}
                    className="flex-1 bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded text-xs flex items-center justify-center gap-1"
                  >
                    <ThumbsDown size={14} />
                    Loss
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {signals.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-800">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-gray-400 text-xs mb-1">Total Signals</div>
              <div className="font-semibold">{signals.length}</div>
            </div>
            <div>
              <div className="text-gray-400 text-xs mb-1">Avg Confidence</div>
              <div className="font-semibold">
                {(
                  signals.reduce((sum, s) => sum + s.confidence, 0) / signals.length
                ).toFixed(1)}
                %
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
