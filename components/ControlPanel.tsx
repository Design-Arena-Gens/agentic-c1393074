'use client';

import { useState } from 'react';
import { Settings, Play, Pause, Bell, BellOff, Brain } from 'lucide-react';
import { RSIConfig, AlertCondition } from '@/lib/types';

interface ControlPanelProps {
  rsiConfig: RSIConfig;
  onRSIConfigChange: (config: RSIConfig) => void;
  isAutoTrading: boolean;
  onAutoTradingToggle: () => void;
  mlStats: { samplesCollected: number; isTraining: boolean; modelInitialized: boolean };
  alerts: AlertCondition[];
  onAddAlert: (alert: Omit<AlertCondition, 'id'>) => void;
  onRemoveAlert: (id: string) => void;
  onToggleAlert: (id: string) => void;
}

export default function ControlPanel({
  rsiConfig,
  onRSIConfigChange,
  isAutoTrading,
  onAutoTradingToggle,
  mlStats,
  alerts,
  onAddAlert,
  onRemoveAlert,
  onToggleAlert,
}: ControlPanelProps) {
  const [showRSISettings, setShowRSISettings] = useState(false);
  const [showAlertForm, setShowAlertForm] = useState(false);
  const [newAlert, setNewAlert] = useState({
    type: 'price' as 'price' | 'rsi' | 'signal',
    condition: 'above',
    value: 0,
    enabled: true,
  });

  const handleRSIChange = (field: keyof RSIConfig, value: number) => {
    onRSIConfigChange({ ...rsiConfig, [field]: value });
  };

  const handleAddAlert = () => {
    if (newAlert.type === 'signal' || newAlert.value > 0) {
      onAddAlert(newAlert);
      setNewAlert({
        type: 'price',
        condition: 'above',
        value: 0,
        enabled: true,
      });
      setShowAlertForm(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Auto Trading Control */}
      <div className="bg-gray-900 rounded-lg p-4">
        <h3 className="text-lg font-semibold mb-4">Trading Control</h3>
        <button
          onClick={onAutoTradingToggle}
          className={`w-full py-3 px-4 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors ${
            isAutoTrading
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-green-600 hover:bg-green-700 text-white'
          }`}
        >
          {isAutoTrading ? (
            <>
              <Pause size={20} />
              Stop Auto Trading
            </>
          ) : (
            <>
              <Play size={20} />
              Start Auto Trading
            </>
          )}
        </button>
        {isAutoTrading && (
          <div className="mt-3 p-3 bg-green-900/20 border border-green-800 rounded text-sm text-green-400">
            AI is actively analyzing the market and generating signals
          </div>
        )}
      </div>

      {/* ML Stats */}
      <div className="bg-gray-900 rounded-lg p-4">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Brain size={20} />
          Machine Learning
        </h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-gray-400 text-sm">Model Status</span>
            <span className={`text-sm font-semibold ${mlStats.modelInitialized ? 'text-green-400' : 'text-yellow-400'}`}>
              {mlStats.modelInitialized ? 'Active' : 'Initializing'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400 text-sm">Training Samples</span>
            <span className="text-sm font-semibold">{mlStats.samplesCollected}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400 text-sm">Training Status</span>
            <span className={`text-sm font-semibold ${mlStats.isTraining ? 'text-blue-400' : 'text-gray-400'}`}>
              {mlStats.isTraining ? 'Training...' : 'Ready'}
            </span>
          </div>
          <div className="mt-3 p-3 bg-blue-900/20 border border-blue-800 rounded text-xs text-blue-400">
            The AI learns from signal outcomes and improves predictions over time through trial and error
          </div>
        </div>
      </div>

      {/* RSI Configuration */}
      <div className="bg-gray-900 rounded-lg p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">RSI Settings</h3>
          <button
            onClick={() => setShowRSISettings(!showRSISettings)}
            className="text-gray-400 hover:text-white"
          >
            <Settings size={20} />
          </button>
        </div>

        {showRSISettings && (
          <div className="space-y-4">
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Period</label>
              <input
                type="number"
                value={rsiConfig.period}
                onChange={(e) => handleRSIChange('period', parseInt(e.target.value))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white"
                min="5"
                max="50"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Overbought Level</label>
              <input
                type="number"
                value={rsiConfig.overbought}
                onChange={(e) => handleRSIChange('overbought', parseInt(e.target.value))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white"
                min="50"
                max="90"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Oversold Level</label>
              <input
                type="number"
                value={rsiConfig.oversold}
                onChange={(e) => handleRSIChange('oversold', parseInt(e.target.value))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white"
                min="10"
                max="50"
              />
            </div>
            <div>
              <label className="text-sm text-gray-400 mb-1 block">Smoothing</label>
              <input
                type="number"
                value={rsiConfig.smoothing}
                onChange={(e) => handleRSIChange('smoothing', parseInt(e.target.value))}
                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white"
                min="1"
                max="10"
              />
            </div>
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
          <div className="bg-gray-800 p-2 rounded text-center">
            <div className="text-gray-400 text-xs">Period</div>
            <div className="font-semibold">{rsiConfig.period}</div>
          </div>
          <div className="bg-gray-800 p-2 rounded text-center">
            <div className="text-gray-400 text-xs">OB</div>
            <div className="font-semibold">{rsiConfig.overbought}</div>
          </div>
          <div className="bg-gray-800 p-2 rounded text-center">
            <div className="text-gray-400 text-xs">OS</div>
            <div className="font-semibold">{rsiConfig.oversold}</div>
          </div>
        </div>
      </div>

      {/* Alerts */}
      <div className="bg-gray-900 rounded-lg p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Bell size={20} />
            Alerts
          </h3>
          <button
            onClick={() => setShowAlertForm(!showAlertForm)}
            className="text-sm bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded"
          >
            Add
          </button>
        </div>

        {showAlertForm && (
          <div className="mb-4 p-3 bg-gray-800 rounded space-y-3">
            <select
              value={newAlert.type}
              onChange={(e) => setNewAlert({ ...newAlert, type: e.target.value as any })}
              className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white text-sm"
            >
              <option value="price">Price</option>
              <option value="rsi">RSI</option>
              <option value="signal">Signal</option>
            </select>

            {newAlert.type !== 'signal' && (
              <>
                <select
                  value={newAlert.condition}
                  onChange={(e) => setNewAlert({ ...newAlert, condition: e.target.value })}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white text-sm"
                >
                  <option value="above">Above</option>
                  <option value="below">Below</option>
                </select>

                <input
                  type="number"
                  value={newAlert.value}
                  onChange={(e) => setNewAlert({ ...newAlert, value: parseFloat(e.target.value) })}
                  placeholder="Value"
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white text-sm"
                />
              </>
            )}

            {newAlert.type === 'signal' && (
              <select
                value={newAlert.condition}
                onChange={(e) => setNewAlert({ ...newAlert, condition: e.target.value })}
                className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-white text-sm"
              >
                <option value="BUY">Buy Signal</option>
                <option value="SELL">Sell Signal</option>
              </select>
            )}

            <button
              onClick={handleAddAlert}
              className="w-full bg-green-600 hover:bg-green-700 px-3 py-2 rounded text-sm"
            >
              Create Alert
            </button>
          </div>
        )}

        <div className="space-y-2 max-h-60 overflow-y-auto">
          {alerts.length === 0 ? (
            <div className="text-gray-500 text-sm text-center py-4">No alerts configured</div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between bg-gray-800 p-3 rounded text-sm"
              >
                <div className="flex-1">
                  <div className="font-semibold">
                    {alert.type.toUpperCase()} {alert.condition}
                    {alert.type !== 'signal' && ` ${alert.value}`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onToggleAlert(alert.id)}
                    className={`${alert.enabled ? 'text-green-400' : 'text-gray-500'}`}
                  >
                    {alert.enabled ? <Bell size={16} /> : <BellOff size={16} />}
                  </button>
                  <button
                    onClick={() => onRemoveAlert(alert.id)}
                    className="text-red-400 hover:text-red-300 text-xs"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
