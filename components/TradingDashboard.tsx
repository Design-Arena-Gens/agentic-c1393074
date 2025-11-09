'use client';

import { useState, useEffect, useCallback } from 'react';
import TradingChart from './TradingChart';
import ControlPanel from './ControlPanel';
import SignalPanel from './SignalPanel';
import MarketSentimentPanel from './MarketSentimentPanel';
import TimeframePanel from './TimeframePanel';
import { dataService } from '@/lib/dataService';
import { technicalAnalysis } from '@/lib/technicalAnalysis';
import { signalGenerator } from '@/lib/signalGenerator';
import { mlEngine } from '@/lib/mlEngine';
import {
  CandleData,
  RSIConfig,
  TradingSignal,
  SupportResistanceLevel,
  MarketSentiment,
  TimeframeAnalysis,
  AlertCondition,
} from '@/lib/types';

const TIMEFRAMES = ['1m', '5m', '15m', '1h', '4h', '1D'];

export default function TradingDashboard() {
  const [activeTimeframe, setActiveTimeframe] = useState('1h');
  const [chartData, setChartData] = useState<CandleData[]>([]);
  const [allTimeframeData, setAllTimeframeData] = useState<Map<string, CandleData[]>>(new Map());
  const [rsiConfig, setRsiConfig] = useState<RSIConfig>({
    period: 14,
    overbought: 70,
    oversold: 30,
    smoothing: 3,
  });
  const [rsiData, setRsiData] = useState<number[]>([]);
  const [supportResistance, setSupportResistance] = useState<SupportResistanceLevel[]>([]);
  const [signals, setSignals] = useState<TradingSignal[]>([]);
  const [currentPrice, setCurrentPrice] = useState<number>(0);
  const [marketSentiment, setMarketSentiment] = useState<MarketSentiment>({
    btcCorrelation: 0.75,
    ethDominance: 18.5,
    volatility: 45,
    newsScore: 62,
    fearGreedIndex: 58,
    trend: 'neutral',
  });
  const [timeframeAnalyses, setTimeframeAnalyses] = useState<TimeframeAnalysis[]>([]);
  const [alerts, setAlerts] = useState<AlertCondition[]>([]);
  const [isAutoTrading, setIsAutoTrading] = useState(false);
  const [mlStats, setMlStats] = useState({ samplesCollected: 0, isTraining: false, modelInitialized: false });

  // Initialize ML engine
  useEffect(() => {
    mlEngine.initialize();
  }, []);

  // Fetch data for all timeframes
  const fetchAllData = useCallback(async () => {
    const dataMap = new Map<string, CandleData[]>();

    for (const timeframe of TIMEFRAMES) {
      const data = await dataService.fetchETHCandles(timeframe, 500);
      dataMap.set(timeframe, data);
    }

    setAllTimeframeData(dataMap);
    setChartData(dataMap.get(activeTimeframe) || []);

    // Update current price
    const price = await dataService.fetchCurrentPrice();
    setCurrentPrice(price);

    // Update market data
    const marketData = await dataService.fetchMarketData();
    const btcPrice = await dataService.fetchBTCPrice();

    setMarketSentiment({
      btcCorrelation: 0.75 + (Math.random() - 0.5) * 0.2,
      ethDominance: marketData.dominance,
      volatility: Math.min(100, Math.abs(marketData.priceChange24h) * 5 + 30),
      newsScore: marketData.sentiment,
      fearGreedIndex: 50 + marketData.priceChange24h * 2,
      trend: marketData.priceChange24h > 2 ? 'bullish' : marketData.priceChange24h < -2 ? 'bearish' : 'neutral',
    });
  }, [activeTimeframe]);

  // Analyze technical indicators
  const analyzeData = useCallback(() => {
    if (chartData.length === 0) return;

    // Calculate RSI
    const rsi = technicalAnalysis.calculateRSI(chartData, rsiConfig);
    setRsiData(rsi);

    // Find support/resistance
    const levels = technicalAnalysis.findSupportResistance(chartData, 100);
    setSupportResistance(levels);

    // Analyze all timeframes
    const analyses: TimeframeAnalysis[] = [];
    for (const [timeframe, data] of allTimeframeData.entries()) {
      const tfRsi = technicalAnalysis.calculateRSI(data, rsiConfig);
      const currentRSI = tfRsi[tfRsi.length - 1] || 50;
      const trend = technicalAnalysis.detectTrend(data);
      const tfLevels = technicalAnalysis.findSupportResistance(data);

      const price = data[data.length - 1]?.close || currentPrice;
      const support = tfLevels.find(l => l.type === 'support' && l.price < price);
      const resistance = tfLevels.find(l => l.type === 'resistance' && l.price > price);

      analyses.push({
        timeframe,
        trend,
        rsi: currentRSI,
        support: support?.price || null,
        resistance: resistance?.price || null,
        confidence: 50 + (trend !== 'neutral' ? 20 : 0),
      });
    }
    setTimeframeAnalyses(analyses);

    // Get ML stats
    setMlStats(mlEngine.getTrainingStats());
  }, [chartData, rsiConfig, allTimeframeData, currentPrice]);

  // Generate trading signals
  const generateSignal = useCallback(async () => {
    if (allTimeframeData.size === 0 || !isAutoTrading) return;

    const signal = await signalGenerator.generateSignal(
      allTimeframeData,
      rsiConfig,
      currentPrice,
      marketSentiment
    );

    if (signal) {
      setSignals(prev => [signal, ...prev.slice(0, 19)]); // Keep last 20 signals

      // Check alerts
      checkAlerts(signal);
    }
  }, [allTimeframeData, rsiConfig, currentPrice, marketSentiment, isAutoTrading]);

  // Check alert conditions
  const checkAlerts = (signal: TradingSignal) => {
    alerts.forEach(alert => {
      if (!alert.enabled) return;

      let triggered = false;

      if (alert.type === 'price' && alert.condition === 'above' && currentPrice > alert.value) {
        triggered = true;
      } else if (alert.type === 'price' && alert.condition === 'below' && currentPrice < alert.value) {
        triggered = true;
      } else if (alert.type === 'rsi' && alert.condition === 'above' && signal.rsi > alert.value) {
        triggered = true;
      } else if (alert.type === 'rsi' && alert.condition === 'below' && signal.rsi < alert.value) {
        triggered = true;
      } else if (alert.type === 'signal' && signal.type === alert.condition) {
        triggered = true;
      }

      if (triggered) {
        console.log(`Alert triggered: ${alert.type} ${alert.condition} ${alert.value}`);
        // In a real app, this would trigger a notification
      }
    });
  };

  // Initial data fetch
  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  // Periodic updates
  useEffect(() => {
    const interval = setInterval(() => {
      fetchAllData();
    }, 15000); // Update every 15 seconds

    return () => clearInterval(interval);
  }, [fetchAllData]);

  // Analyze when data changes
  useEffect(() => {
    analyzeData();
  }, [analyzeData]);

  // Generate signals periodically
  useEffect(() => {
    if (!isAutoTrading) return;

    const interval = setInterval(() => {
      generateSignal();
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [generateSignal, isAutoTrading]);

  // Update chart when timeframe changes
  useEffect(() => {
    const data = allTimeframeData.get(activeTimeframe);
    if (data) {
      setChartData(data);
    }
  }, [activeTimeframe, allTimeframeData]);

  const handleTimeframeChange = (timeframe: string) => {
    setActiveTimeframe(timeframe);
  };

  const handleRSIConfigChange = (config: RSIConfig) => {
    setRsiConfig(config);
  };

  const handleAutoTradingToggle = () => {
    setIsAutoTrading(!isAutoTrading);
  };

  const handleSignalFeedback = async (signalId: string, outcome: 'profit' | 'loss' | 'neutral') => {
    const signal = signals.find(s => s.id === signalId);
    if (signal && chartData.length > 0) {
      await signalGenerator.provideFeedback(signal, outcome, chartData, rsiData);
      setMlStats(mlEngine.getTrainingStats());
    }
  };

  const handleAddAlert = (alert: Omit<AlertCondition, 'id'>) => {
    const newAlert: AlertCondition = {
      ...alert,
      id: `alert_${Date.now()}`,
    };
    setAlerts(prev => [...prev, newAlert]);
  };

  const handleRemoveAlert = (id: string) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  };

  const handleToggleAlert = (id: string) => {
    setAlerts(prev =>
      prev.map(a => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
  };

  return (
    <div className="min-h-screen bg-gray-950 text-white p-4">
      <div className="max-w-[1800px] mx-auto">
        <header className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Advanced AI Trading Agent</h1>
          <p className="text-gray-400">Ethereum (ETH/USDT) - Multi-Timeframe Analysis with Machine Learning</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-4">
          <div className="lg:col-span-3">
            <TimeframePanel
              timeframes={TIMEFRAMES}
              activeTimeframe={activeTimeframe}
              onTimeframeChange={handleTimeframeChange}
              analyses={timeframeAnalyses}
            />
          </div>
          <div>
            <MarketSentimentPanel sentiment={marketSentiment} currentPrice={currentPrice} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-3 space-y-4">
            <TradingChart
              data={chartData}
              rsiData={rsiData}
              supportResistance={supportResistance}
              signals={signals}
              activeTimeframe={activeTimeframe}
            />
          </div>

          <div className="space-y-4">
            <ControlPanel
              rsiConfig={rsiConfig}
              onRSIConfigChange={handleRSIConfigChange}
              isAutoTrading={isAutoTrading}
              onAutoTradingToggle={handleAutoTradingToggle}
              mlStats={mlStats}
              alerts={alerts}
              onAddAlert={handleAddAlert}
              onRemoveAlert={handleRemoveAlert}
              onToggleAlert={handleToggleAlert}
            />

            <SignalPanel
              signals={signals}
              onFeedback={handleSignalFeedback}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
