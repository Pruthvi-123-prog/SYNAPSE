import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';
import { Activity, Droplets, Gauge, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';

const AnalyticsDashboard = ({ rainfallSensors, drainageSensors }) => {
  const [chartData, setChartData] = useState([]);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    // Generate chart data from sensor readings
    const now = new Date();
    const newDataPoint = {
      time: now.toLocaleTimeString(),
      timestamp: now.getTime(),
      avgRainfall: rainfallSensors.reduce((sum, sensor) => sum + (sensor.intensity || 0), 0) / rainfallSensors.length,
      avgWaterLevel: drainageSensors.reduce((sum, sensor) => sum + (sensor.waterLevel || 0), 0) / drainageSensors.length,
      avgFlowSpeed: drainageSensors.reduce((sum, sensor) => sum + (sensor.flowSpeed || 0), 0) / drainageSensors.length,
      avgPressure: drainageSensors.reduce((sum, sensor) => sum + (sensor.pressure || 0), 0) / drainageSensors.length,
    };

    setChartData(prev => {
      const updated = [...prev, newDataPoint];
      // Keep only last 20 data points
      return updated.slice(-20);
    });

    // Check for alerts
    checkAlerts();
  }, [rainfallSensors, drainageSensors]);

  const checkAlerts = () => {
    const newAlerts = [];

    // Check rainfall alerts
    rainfallSensors.forEach(sensor => {
      if (sensor.intensity > 50) {
        newAlerts.push({
          id: `rain-${sensor.id}-${Date.now()}`,
          type: 'critical',
          message: `Critical rainfall at ${sensor.name}: ${sensor.intensity.toFixed(1)} mm/h`,
          timestamp: new Date()
        });
      } else if (sensor.intensity > 25) {
        newAlerts.push({
          id: `rain-${sensor.id}-${Date.now()}`,
          type: 'warning',
          message: `High rainfall at ${sensor.name}: ${sensor.intensity.toFixed(1)} mm/h`,
          timestamp: new Date()
        });
      }
    });

    // Check drainage alerts
    drainageSensors.forEach(sensor => {
      if (sensor.waterLevel > 13.0) {
        newAlerts.push({
          id: `drain-${sensor.id}-${Date.now()}`,
          type: 'critical',
          message: `Critical water level at ${sensor.name}: ${sensor.waterLevel.toFixed(1)} ft`,
          timestamp: new Date()
        });
      } else if (sensor.waterLevel > 11.0) {
        newAlerts.push({
          id: `drain-${sensor.id}-${Date.now()}`,
          type: 'warning',
          message: `High water level at ${sensor.name}: ${sensor.waterLevel.toFixed(1)} ft`,
          timestamp: new Date()
        });
      }

      if (sensor.flowSpeed < 0.5) {
        newAlerts.push({
          id: `flow-${sensor.id}-${Date.now()}`,
          type: 'warning',
          message: `Low flow speed at ${sensor.name}: ${sensor.flowSpeed.toFixed(1)} m/s`,
          timestamp: new Date()
        });
      }
    });

    setAlerts(prev => {
      const combined = [...prev, ...newAlerts];
      // Keep only last 10 alerts
      return combined.slice(-10);
    });
  };

  const getAlertIcon = (type) => {
    switch (type) {
      case 'critical':
        return <AlertTriangle className="w-4 h-4 text-red-600" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
      default:
        return <Activity className="w-4 h-4 text-blue-600" />;
    }
  };

  const getAlertColor = (type) => {
    switch (type) {
      case 'critical':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      default:
        return 'bg-blue-50 border-blue-200 text-blue-800';
    }
  };

  const getStatusIcon = (value, thresholds) => {
    if (value > thresholds.critical) {
      return <TrendingUp className="w-4 h-4 text-red-600" />;
    } else if (value > thresholds.warning) {
      return <TrendingUp className="w-4 h-4 text-yellow-600" />;
    } else {
      return <TrendingDown className="w-4 h-4 text-green-600" />;
    }
  };

  return (
    <div className="p-4 space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-800 flex items-center">
          <Activity className="w-5 h-5 mr-2" />
          Real-time Analytics
        </h3>
        <div className="text-sm text-gray-500">
          Last updated: {new Date().toLocaleTimeString()}
        </div>
      </div>

      {/* Current Status Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-lg border shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-gray-700">Avg Rainfall</h4>
            {getStatusIcon(chartData[chartData.length - 1]?.avgRainfall || 0, { warning: 25, critical: 50 })}
          </div>
          <div className="text-2xl font-bold text-blue-600">
            {chartData[chartData.length - 1]?.avgRainfall?.toFixed(1) || 0} mm/h
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-gray-700">Avg Water Level</h4>
            {getStatusIcon(chartData[chartData.length - 1]?.avgWaterLevel || 0, { warning: 11, critical: 13 })}
          </div>
          <div className="text-2xl font-bold text-blue-600">
            {chartData[chartData.length - 1]?.avgWaterLevel?.toFixed(1) || 0} ft
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-gray-700">Avg Flow Speed</h4>
            {getStatusIcon(chartData[chartData.length - 1]?.avgFlowSpeed || 0, { warning: 0.8, critical: 0.5 })}
          </div>
          <div className="text-2xl font-bold text-green-600">
            {chartData[chartData.length - 1]?.avgFlowSpeed?.toFixed(1) || 0} m/s
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-medium text-gray-700">Avg Pressure</h4>
            {getStatusIcon(chartData[chartData.length - 1]?.avgPressure || 0, { warning: 120, critical: 150 })}
          </div>
          <div className="text-2xl font-bold text-purple-600">
            {chartData[chartData.length - 1]?.avgPressure?.toFixed(1) || 0} kPa
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="space-y-6">
        {/* Water Level Chart */}
        <div className="bg-white p-4 rounded-lg border shadow-sm">
          <h4 className="font-medium text-gray-700 mb-4 flex items-center">
            <Droplets className="w-4 h-4 mr-2" />
            Water Level vs Time
          </h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis domain={[8, 16]} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="avgWaterLevel"
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.3}
                />
                {/* Safe zone line */}
                <Line
                  type="monotone"
                  dataKey={() => 9.5}
                  stroke="#10B981"
                  strokeDasharray="5 5"
                  strokeWidth={2}
                />
                {/* Overflow line */}
                <Line
                  type="monotone"
                  dataKey={() => 13}
                  stroke="#EF4444"
                  strokeDasharray="5 5"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 text-xs text-gray-500 flex justify-between">
            <span className="text-green-600">Safe Zone: &lt; 9.5 ft</span>
            <span className="text-red-600">Overflow: &gt; 13 ft</span>
          </div>
        </div>

        {/* Flow Speed Chart */}
        <div className="bg-white p-4 rounded-lg border shadow-sm">
          <h4 className="font-medium text-gray-700 mb-4 flex items-center">
            <Gauge className="w-4 h-4 mr-2" />
            Flow Speed vs Time
          </h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis domain={[0, 2]} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="avgFlowSpeed"
                  stroke="#10B981"
                  strokeWidth={2}
                  dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pressure Chart */}
        <div className="bg-white p-4 rounded-lg border shadow-sm">
          <h4 className="font-medium text-gray-700 mb-4 flex items-center">
            <Activity className="w-4 h-4 mr-2" />
            Pressure vs Time
          </h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="time" />
                <YAxis domain={[80, 200]} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="avgPressure"
                  stroke="#8B5CF6"
                  strokeWidth={2}
                  dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="bg-white p-4 rounded-lg border shadow-sm">
          <h4 className="font-medium text-gray-700 mb-4 flex items-center">
            <AlertTriangle className="w-4 h-4 mr-2" />
            Live Alerts ({alerts.length})
          </h4>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {alerts.slice(-5).map((alert) => (
              <div
                key={alert.id}
                className={`p-3 rounded-lg border ${getAlertColor(alert.type)}`}
              >
                <div className="flex items-start space-x-2">
                  {getAlertIcon(alert.type)}
                  <div className="flex-1">
                    <p className="text-sm font-medium">{alert.message}</p>
                    <p className="text-xs opacity-75">
                      {alert.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalyticsDashboard;


