import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, BarChart, Bar, Cell
} from 'recharts';
import {
  Activity, Zap, Users, TrendingUp, TrendingDown, AlertTriangle,
  Clock, Wifi, WifiOff, PlayCircle, PauseCircle, RotateCcw
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

interface RealTimeDataPoint {
  timestamp: number;
  datetime: string;
  activeResponses: number;
  totalResponses: number;
  responseRate: number;
  avgCompletionTime: number;
  engagementScore: number;
  sentimentScore: number;
  dropOffRate: number;
  serverLoad: number;
  errorRate: number;
  uniqueUsers: number;
  geolocation?: {
    country: string;
    region: string;
    count: number;
  }[];
  deviceTypes?: {
    desktop: number;
    mobile: number;
    tablet: number;
  };
  alerts?: {
    level: 'info' | 'warning' | 'error';
    message: string;
    timestamp: number;
  }[];
}

interface RealTimeMonitorProps {
  wsUrl?: string;
  updateInterval?: number;
  maxDataPoints?: number;
  showAlerts?: boolean;
  showGeography?: boolean;
  showDeviceBreakdown?: boolean;
  onAlert?: (alert: { level: string; message: string }) => void;
  height?: number;
}

const RealTimeMonitor: React.FC<RealTimeMonitorProps> = ({
  wsUrl = 'ws://localhost:8080/analytics',
  updateInterval = 5000,
  maxDataPoints = 100,
  showAlerts = true,
  showGeography = true,
  showDeviceBreakdown = true,
  onAlert,
  height = 400
}) => {
  const [data, setData] = useState<RealTimeDataPoint[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');
  const [isLive, setIsLive] = useState(false);
  const [alerts, setAlerts] = useState<RealTimeDataPoint['alerts']>([]);
  const [selectedMetric, setSelectedMetric] = useState<'responses' | 'engagement' | 'performance'>('responses');

  const wsRef = useRef<WebSocket | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Simulate real-time data for demo purposes
  const generateMockData = (): RealTimeDataPoint => {
    const now = new Date();
    const baseResponses = 1000 + Math.random() * 500;
    const randomVariation = () => 0.8 + Math.random() * 0.4;

    return {
      timestamp: now.getTime(),
      datetime: now.toLocaleTimeString(),
      activeResponses: Math.floor(5 + Math.random() * 20),
      totalResponses: Math.floor(baseResponses * randomVariation()),
      responseRate: 60 + Math.random() * 30,
      avgCompletionTime: 300 + Math.random() * 120,
      engagementScore: 7.0 + Math.random() * 2,
      sentimentScore: 0.6 + Math.random() * 0.3,
      dropOffRate: Math.random() * 15,
      serverLoad: 20 + Math.random() * 60,
      errorRate: Math.random() * 2,
      uniqueUsers: Math.floor(800 + Math.random() * 400),
      geolocation: [
        { country: 'USA', region: 'North America', count: Math.floor(Math.random() * 100) },
        { country: 'UK', region: 'Europe', count: Math.floor(Math.random() * 80) },
        { country: 'Australia', region: 'Asia-Pacific', count: Math.floor(Math.random() * 60) },
        { country: 'Canada', region: 'North America', count: Math.floor(Math.random() * 40) }
      ],
      deviceTypes: {
        desktop: Math.floor(40 + Math.random() * 30),
        mobile: Math.floor(35 + Math.random() * 25),
        tablet: Math.floor(5 + Math.random() * 15)
      },
      alerts: Math.random() < 0.1 ? [{
        level: Math.random() < 0.3 ? 'error' : Math.random() < 0.6 ? 'warning' : 'info',
        message: getRandomAlert(),
        timestamp: now.getTime()
      }] : undefined
    };
  };

  const getRandomAlert = (): string => {
    const alerts = [
      'High server load detected',
      'Response rate dropping below threshold',
      'Unusual engagement pattern detected',
      'System performance normal',
      'New survey deployment successful',
      'Database connection restored',
      'Cache performance optimized'
    ];
    return alerts[Math.floor(Math.random() * alerts.length)];
  };

  // WebSocket connection management
  const connectWebSocket = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    setConnectionStatus('connecting');

    try {
      wsRef.current = new WebSocket(wsUrl);

      wsRef.current.onopen = () => {
        setConnectionStatus('connected');
        console.log('WebSocket connected');
      };

      wsRef.current.onmessage = (event) => {
        try {
          const newDataPoint = JSON.parse(event.data) as RealTimeDataPoint;
          addDataPoint(newDataPoint);

          if (newDataPoint.alerts && newDataPoint.alerts.length > 0) {
            newDataPoint.alerts.forEach(alert => {
              setAlerts(prev => [...prev.slice(-19), alert]); // Keep last 20 alerts
              onAlert?.(alert);
            });
          }
        } catch (error) {
          console.error('Error parsing WebSocket data:', error);
        }
      };

      wsRef.current.onclose = () => {
        setConnectionStatus('disconnected');
        console.log('WebSocket disconnected');

        // Auto-reconnect after 3 seconds
        retryTimeoutRef.current = setTimeout(() => {
          if (isLive) {
            connectWebSocket();
          }
        }, 3000);
      };

      wsRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnectionStatus('disconnected');
      };

    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
      setConnectionStatus('disconnected');

      // Fall back to polling mode
      startPolling();
    }
  };

  const disconnectWebSocket = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
    }
  };

  // Polling mode fallback
  const startPolling = () => {
    if (intervalRef.current) return;

    intervalRef.current = setInterval(() => {
      const newDataPoint = generateMockData();
      addDataPoint(newDataPoint);

      if (newDataPoint.alerts && newDataPoint.alerts.length > 0) {
        newDataPoint.alerts.forEach(alert => {
          setAlerts(prev => [...prev.slice(-19), alert]);
          onAlert?.(alert);
        });
      }
    }, updateInterval);
  };

  const stopPolling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const addDataPoint = (newDataPoint: RealTimeDataPoint) => {
    setData(prevData => {
      const updatedData = [...prevData, newDataPoint];
      return updatedData.slice(-maxDataPoints);
    });
  };

  // Control functions
  const startMonitoring = () => {
    setIsLive(true);
    connectWebSocket();
    // If WebSocket fails, polling will start automatically
  };

  const stopMonitoring = () => {
    setIsLive(false);
    disconnectWebSocket();
    stopPolling();
  };

  const resetData = () => {
    setData([]);
    setAlerts([]);
  };

  // Calculate real-time statistics
  const currentStats = useMemo(() => {
    if (data.length === 0) return null;

    const latest = data[data.length - 1];
    const previous = data.length > 1 ? data[data.length - 2] : latest;

    return {
      activeResponses: latest.activeResponses,
      totalResponses: latest.totalResponses,
      responseRate: latest.responseRate,
      avgCompletionTime: latest.avgCompletionTime,
      engagementScore: latest.engagementScore,
      sentimentScore: latest.sentimentScore,
      dropOffRate: latest.dropOffRate,
      serverLoad: latest.serverLoad,
      errorRate: latest.errorRate,
      uniqueUsers: latest.uniqueUsers,

      // Trends (compared to previous data point)
      responsesTrend: latest.totalResponses - previous.totalResponses,
      engagementTrend: latest.engagementScore - previous.engagementScore,
      sentimentTrend: latest.sentimentScore - previous.sentimentScore,
      errorRateTrend: latest.errorRate - previous.errorRate,

      // Performance indicators
      systemHealth: latest.serverLoad < 70 && latest.errorRate < 1 ? 'healthy' :
                   latest.serverLoad < 90 && latest.errorRate < 3 ? 'warning' : 'critical',

      lastUpdate: latest.timestamp
    };
  }, [data]);

  // Custom tooltip for real-time charts
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload || !payload.length) return null;

    return (
      <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
        <p className="font-medium text-gray-900 mb-2">{label}</p>
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2">
            <div
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-sm text-gray-600">{entry.name}:</span>
            <span className="text-sm font-medium">{entry.value}</span>
          </div>
        ))}
      </div>
    );
  };

  const getTrendIcon = (trend: number, threshold = 0) => {
    if (Math.abs(trend) <= threshold) return <Activity className="h-4 w-4 text-gray-400" />;
    return trend > 0 ?
      <TrendingUp className="h-4 w-4 text-green-600" /> :
      <TrendingDown className="h-4 w-4 text-red-600" />;
  };

  const getConnectionStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected':
        return <Wifi className="h-4 w-4 text-green-600" />;
      case 'connecting':
        return <Activity className="h-4 w-4 text-yellow-600 animate-pulse" />;
      default:
        return <WifiOff className="h-4 w-4 text-red-600" />;
    }
  };

  const renderChart = () => {
    if (data.length === 0) return null;

    const chartData = data.slice(-50); // Show last 50 data points

    switch (selectedMetric) {
      case 'engagement':
        return (
          <AreaChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="datetime" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="engagementScore"
              stroke="#3B82F6"
              fill="#3B82F6"
              fillOpacity={0.3}
              name="Engagement Score"
            />
            <Area
              type="monotone"
              dataKey="sentimentScore"
              stroke="#10B981"
              fill="#10B981"
              fillOpacity={0.3}
              name="Sentiment Score"
            />
          </AreaChart>
        );

      case 'performance':
        return (
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="datetime" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="serverLoad"
              stroke="#F59E0B"
              strokeWidth={2}
              dot={false}
              name="Server Load (%)"
            />
            <Line
              type="monotone"
              dataKey="errorRate"
              stroke="#EF4444"
              strokeWidth={2}
              dot={false}
              name="Error Rate (%)"
            />
          </LineChart>
        );

      default:
        return (
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="datetime" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} />
            <Line
              type="monotone"
              dataKey="activeResponses"
              stroke="#3B82F6"
              strokeWidth={2}
              dot={{ fill: '#3B82F6', strokeWidth: 2, r: 3 }}
              name="Active Responses"
            />
            <Line
              type="monotone"
              dataKey="responseRate"
              stroke="#10B981"
              strokeWidth={2}
              dot={false}
              name="Response Rate (%)"
            />
          </LineChart>
        );
    }
  };

  useEffect(() => {
    // Start with mock data for demo
    if (isLive) {
      startPolling();
    }

    return () => {
      disconnectWebSocket();
      stopPolling();
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, [isLive]);

  return (
    <div className="space-y-6">
      {/* Controls and Status */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-blue-600" />
              <CardTitle>Real-Time Monitoring</CardTitle>
              <Badge
                variant="outline"
                className={`${
                  connectionStatus === 'connected' ? 'text-green-600' :
                  connectionStatus === 'connecting' ? 'text-yellow-600' : 'text-red-600'
                }`}
              >
                {getConnectionStatusIcon()}
                {connectionStatus}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={isLive ? 'default' : 'outline'}
                size="sm"
                onClick={isLive ? stopMonitoring : startMonitoring}
                className="gap-2"
              >
                {isLive ? (
                  <>
                    <PauseCircle className="h-4 w-4" />
                    Stop
                  </>
                ) : (
                  <>
                    <PlayCircle className="h-4 w-4" />
                    Start
                  </>
                )}
              </Button>
              <Button variant="outline" size="sm" onClick={resetData} className="gap-2">
                <RotateCcw className="h-4 w-4" />
                Reset
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Real-Time Statistics */}
      {currentStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {currentStats.activeResponses}
                  </div>
                  <div className="text-sm text-gray-600">Active Now</div>
                </div>
                <Users className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {currentStats.totalResponses.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">Total Responses</div>
                  <div className="flex items-center gap-1 mt-1">
                    {getTrendIcon(currentStats.responsesTrend)}
                    <span className="text-xs text-gray-500">
                      {currentStats.responsesTrend > 0 ? '+' : ''}{currentStats.responsesTrend}
                    </span>
                  </div>
                </div>
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {currentStats.engagementScore.toFixed(1)}
                  </div>
                  <div className="text-sm text-gray-600">Engagement</div>
                  <div className="flex items-center gap-1 mt-1">
                    {getTrendIcon(currentStats.engagementTrend, 0.1)}
                    <span className="text-xs text-gray-500">
                      {currentStats.engagementTrend > 0 ? '+' : ''}{currentStats.engagementTrend.toFixed(1)}
                    </span>
                  </div>
                </div>
                <Activity className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {currentStats.responseRate.toFixed(0)}%
                  </div>
                  <div className="text-sm text-gray-600">Response Rate</div>
                </div>
                <Target className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {Math.round(currentStats.avgCompletionTime / 60)}m
                  </div>
                  <div className="text-sm text-gray-600">Avg Time</div>
                </div>
                <Clock className="h-8 w-8 text-teal-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className={`text-2xl font-bold ${
                    currentStats.systemHealth === 'healthy' ? 'text-green-600' :
                    currentStats.systemHealth === 'warning' ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {currentStats.systemHealth === 'healthy' ? '✓' :
                     currentStats.systemHealth === 'warning' ? '⚠' : '✗'}
                  </div>
                  <div className="text-sm text-gray-600">System Health</div>
                  <div className="text-xs text-gray-500">
                    {currentStats.serverLoad.toFixed(0)}% load
                  </div>
                </div>
                <AlertTriangle className={`h-8 w-8 ${
                  currentStats.systemHealth === 'healthy' ? 'text-green-600' :
                  currentStats.systemHealth === 'warning' ? 'text-yellow-600' : 'text-red-600'
                }`} />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Chart Selection and Display */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Real-Time Charts</CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant={selectedMetric === 'responses' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedMetric('responses')}
              >
                Responses
              </Button>
              <Button
                variant={selectedMetric === 'engagement' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedMetric('engagement')}
              >
                Engagement
              </Button>
              <Button
                variant={selectedMetric === 'performance' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedMetric('performance')}
              >
                Performance
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={height}>
            {renderChart()}
          </ResponsiveContainer>
          {currentStats && (
            <div className="mt-4 text-xs text-gray-500 text-center">
              Last updated: {new Date(currentStats.lastUpdate).toLocaleTimeString()} •
              {data.length} data points • Updates every {updateInterval / 1000}s
            </div>
          )}
        </CardContent>
      </Card>

      {/* Alerts Panel */}
      {showAlerts && alerts.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Recent Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {alerts.slice(-5).reverse().map((alert, index) => (
                <div
                  key={index}
                  className={`flex items-center gap-3 p-2 rounded-lg text-sm ${
                    alert.level === 'error' ? 'bg-red-50 text-red-800' :
                    alert.level === 'warning' ? 'bg-yellow-50 text-yellow-800' :
                    'bg-blue-50 text-blue-800'
                  }`}
                >
                  <div className={`w-2 h-2 rounded-full ${
                    alert.level === 'error' ? 'bg-red-600' :
                    alert.level === 'warning' ? 'bg-yellow-600' : 'bg-blue-600'
                  }`} />
                  <span className="flex-1">{alert.message}</span>
                  <span className="text-xs opacity-75">
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Geographic Distribution */}
      {showGeography && currentStats?.lastUpdate && data.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Geographic Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data[data.length - 1]?.geolocation || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="country" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export { RealTimeMonitor };