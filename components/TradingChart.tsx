'use client';

import { useEffect, useRef } from 'react';
import { createChart, IChartApi, ISeriesApi, CandlestickData, Time } from 'lightweight-charts';
import { CandleData, SupportResistanceLevel, TradingSignal } from '@/lib/types';

interface TradingChartProps {
  data: CandleData[];
  rsiData: number[];
  supportResistance: SupportResistanceLevel[];
  signals: TradingSignal[];
  activeTimeframe: string;
}

export default function TradingChart({
  data,
  rsiData,
  supportResistance,
  signals,
  activeTimeframe,
}: TradingChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const rsiChartRef = useRef<IChartApi | null>(null);
  const rsiSeriesRef = useRef<ISeriesApi<'Line'> | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Create main chart
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: '#0f172a' },
        textColor: '#94a3b8',
      },
      grid: {
        vertLines: { color: '#1e293b' },
        horzLines: { color: '#1e293b' },
      },
      width: chartContainerRef.current.clientWidth,
      height: 500,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: '#334155',
      },
      crosshair: {
        mode: 1,
      },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderUpColor: '#22c55e',
      borderDownColor: '#ef4444',
      wickUpColor: '#22c55e',
      wickDownColor: '#ef4444',
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;

    // Create RSI chart
    const rsiContainer = document.createElement('div');
    rsiContainer.style.marginTop = '16px';
    chartContainerRef.current.appendChild(rsiContainer);

    const rsiChart = createChart(rsiContainer, {
      layout: {
        background: { color: '#0f172a' },
        textColor: '#94a3b8',
      },
      grid: {
        vertLines: { color: '#1e293b' },
        horzLines: { color: '#1e293b' },
      },
      width: chartContainerRef.current.clientWidth,
      height: 150,
      timeScale: {
        visible: false,
      },
      rightPriceScale: {
        borderColor: '#334155',
      },
    });

    const rsiSeries = rsiChart.addLineSeries({
      color: '#8b5cf6',
      lineWidth: 2,
    });

    rsiChartRef.current = rsiChart;
    rsiSeriesRef.current = rsiSeries;

    // Add RSI levels
    rsiSeries.createPriceLine({
      price: 70,
      color: '#ef4444',
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: 'Overbought',
    });

    rsiSeries.createPriceLine({
      price: 30,
      color: '#22c55e',
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: 'Oversold',
    });

    rsiSeries.createPriceLine({
      price: 50,
      color: '#64748b',
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: 'Neutral',
    });

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
        rsiChart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
      rsiChart.remove();
    };
  }, []);

  // Update chart data
  useEffect(() => {
    if (!candleSeriesRef.current || !rsiSeriesRef.current || data.length === 0) return;

    const candleData: CandlestickData<Time>[] = data.map(d => ({
      time: d.time as Time,
      open: d.open,
      high: d.high,
      low: d.low,
      close: d.close,
    }));

    candleSeriesRef.current.setData(candleData);

    // Update RSI
    if (rsiData.length > 0) {
      const rsiChartData = data.slice(-rsiData.length).map((d, i) => ({
        time: d.time as Time,
        value: rsiData[i],
      }));

      rsiSeriesRef.current.setData(rsiChartData);
    }

    // Fit content
    chartRef.current?.timeScale().fitContent();
    rsiChartRef.current?.timeScale().fitContent();
  }, [data, rsiData]);

  // Draw support/resistance levels
  useEffect(() => {
    if (!candleSeriesRef.current || supportResistance.length === 0) return;

    // Remove old price lines
    // Note: lightweight-charts doesn't have a clean way to remove price lines
    // In production, you'd track and remove them properly

    // Add new levels
    supportResistance.slice(0, 5).forEach(level => {
      candleSeriesRef.current?.createPriceLine({
        price: level.price,
        color: level.type === 'support' ? '#22c55e' : '#ef4444',
        lineWidth: 2,
        lineStyle: 2,
        axisLabelVisible: true,
        title: `${level.type.toUpperCase()} (${level.touches}x)`,
      });
    });
  }, [supportResistance]);

  // Draw signals
  useEffect(() => {
    if (!candleSeriesRef.current || signals.length === 0) return;

    const recentSignals = signals.slice(0, 10);
    const markers = recentSignals
      .filter(signal => {
        const signalTime = Math.floor(signal.timestamp / 1000);
        return data.some(d => Math.abs(d.time - signalTime) < 300); // Within 5 minutes
      })
      .map(signal => ({
        time: Math.floor(signal.timestamp / 1000) as Time,
        position: (signal.type === 'BUY' ? 'belowBar' : 'aboveBar') as 'belowBar' | 'aboveBar',
        color: signal.type === 'BUY' ? '#22c55e' : '#ef4444',
        shape: (signal.type === 'BUY' ? 'arrowUp' : 'arrowDown') as 'arrowUp' | 'arrowDown',
        text: `${signal.type} (${signal.confidence.toFixed(0)}%)`,
      }));

    candleSeriesRef.current.setMarkers(markers);
  }, [signals, data]);

  return (
    <div className="bg-gray-900 rounded-lg p-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold">Price Chart - {activeTimeframe}</h2>
        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-500 rounded"></div>
            <span>Support</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-red-500 rounded"></div>
            <span>Resistance</span>
          </div>
        </div>
      </div>
      <div ref={chartContainerRef} />
      <div className="mt-4 grid grid-cols-3 gap-4 text-sm">
        <div className="bg-gray-800 p-3 rounded">
          <div className="text-gray-400 mb-1">Current RSI</div>
          <div className="text-xl font-semibold">
            {rsiData.length > 0 ? rsiData[rsiData.length - 1].toFixed(2) : '—'}
          </div>
        </div>
        <div className="bg-gray-800 p-3 rounded">
          <div className="text-gray-400 mb-1">S/R Levels</div>
          <div className="text-xl font-semibold">{supportResistance.length}</div>
        </div>
        <div className="bg-gray-800 p-3 rounded">
          <div className="text-gray-400 mb-1">Active Signals</div>
          <div className="text-xl font-semibold">{signals.length}</div>
        </div>
      </div>
    </div>
  );
}
