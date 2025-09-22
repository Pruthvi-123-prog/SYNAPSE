import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart, BarChart, Bar } from 'recharts';
import { Activity, Droplets, Gauge, AlertTriangle, TrendingUp, TrendingDown, Clock, Zap, CloudRain } from 'lucide-react';

const AnalyticsPanel = ({ rainfallSensors, drainageSensors, simulationStatus, selectedSensor, onSensorSelect }) => {
  const [chartData, setChartData] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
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
      maxRainfall: Math.max(...rainfallSensors.map(s => s.intensity || 0)),
      maxWaterLevel: Math.max(...drainageSensors.map(s => s.waterLevel || 0)),
    };

    setChartData(prev => {
      const updated = [...prev, newDataPoint];
      // Keep only last 30 data points
      return updated.slice(-30);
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
          timestamp: new Date(),
          sensor: sensor
        });
      } else if (sensor.intensity > 25) {
        newAlerts.push({
          id: `rain-${sensor.id}-${Date.now()}`,
          type: 'warning',
          message: `High rainfall at ${sensor.name}: ${sensor.intensity.toFixed(1)} mm/h`,
          timestamp: new Date(),
          sensor: sensor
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
          timestamp: new Date(),
          sensor: sensor
        });
      } else if (sensor.waterLevel > 11.0) {
        newAlerts.push({
          id: `drain-${sensor.id}-${Date.now()}`,
          type: 'warning',
          message: `High water level at ${sensor.name}: ${sensor.waterLevel.toFixed(1)} ft`,
          timestamp: new Date(),
          sensor: sensor
        });
      }

      if (sensor.flowSpeed < 0.5) {
        newAlerts.push({
          id: `flow-${sensor.id}-${Date.now()}`,
          type: 'warning',
          message: `Low flow speed at ${sensor.name}: ${sensor.flowSpeed.toFixed(1)} m/s`,
          timestamp: new Date(),
          sensor: sensor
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

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}:${mins.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Tab Navigation */}
      <div className="flex border-b">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex-1 px-3 py-2 text-sm font-medium ${
            activeTab === 'overview'
              ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab('sensors')}
          className={`flex-1 px-3 py-2 text-sm font-medium ${
            activeTab === 'sensors'
              ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Sensors
        </button>
        <button
          onClick={() => setActiveTab('alerts')}
          className={`flex-1 px-3 py-2 text-sm font-medium ${
            activeTab === 'alerts'
              ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Alerts
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'overview' && (
          <div className="p-4 space-y-6">
            {/* Current Status Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white p-3 rounded-lg border shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-700 text-sm">Avg Rainfall</h4>
                  {getStatusIcon(chartData[chartData.length - 1]?.avgRainfall || 0, { warning: 25, critical: 50 })}
                </div>
                <div className="text-xl font-bold text-blue-600">
                  {chartData[chartData.length - 1]?.avgRainfall?.toFixed(1) || 0} mm/h
                </div>
              </div>

              <div className="bg-white p-3 rounded-lg border shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-700 text-sm">Avg Water Level</h4>
                  {getStatusIcon(chartData[chartData.length - 1]?.avgWaterLevel || 0, { warning: 11, critical: 13 })}
                </div>
                <div className="text-xl font-bold text-blue-600">
                  {chartData[chartData.length - 1]?.avgWaterLevel?.toFixed(1) || 0} ft
                </div>
              </div>

              <div className="bg-white p-3 rounded-lg border shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-700 text-sm">Avg Flow Speed</h4>
                  {getStatusIcon(chartData[chartData.length - 1]?.avgFlowSpeed || 0, { warning: 0.8, critical: 0.5 })}
                </div>
                <div className="text-xl font-bold text-green-600">
                  {chartData[chartData.length - 1]?.avgFlowSpeed?.toFixed(1) || 0} m/s
                </div>
              </div>

              <div className="bg-white p-3 rounded-lg border shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium text-gray-700 text-sm">Avg Pressure</h4>
                  {getStatusIcon(chartData[chartData.length - 1]?.avgPressure || 0, { warning: 120, critical: 150 })}
                </div>
                <div className="text-xl font-bold text-purple-600">
                  {chartData[chartData.length - 1]?.avgPressure?.toFixed(1) || 0} kPa
                </div>
              </div>
            </div>

            {/* Water Level Chart */}
            <div className="bg-white p-3 rounded-lg border shadow-sm">
              <h4 className="font-medium text-gray-700 mb-3 flex items-center text-sm">
                <Droplets className="w-4 h-4 mr-2" />
                Water Level vs Time
              </h4>
              <div className="h-48">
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
                    <Line
                      type="monotone"
                      dataKey={() => 9.5}
                      stroke="#10B981"
                      strokeDasharray="5 5"
                      strokeWidth={2}
                    />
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
            </div>

            {/* Rainfall Chart */}
            <div className="bg-white p-3 rounded-lg border shadow-sm">
              <h4 className="font-medium text-gray-700 mb-3 flex items-center text-sm">
                <CloudRain className="w-4 h-4 mr-2" />
                Rainfall Intensity vs Time
              </h4>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="avgRainfall"
                      stroke="#3B82F6"
                      strokeWidth={2}
                      dot={{ fill: '#3B82F6', strokeWidth: 2, r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="maxRainfall"
                      stroke="#EF4444"
                      strokeWidth={1}
                      strokeDasharray="5 5"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'sensors' && (
          <div className="p-4 space-y-4">
            {/* Rainfall Sensors */}
            <div>
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center text-sm">
                <CloudRain className="w-4 h-4 mr-2" />
                Rainfall Sensors ({rainfallSensors.length})
              </h3>
              <div className="space-y-2">
                {rainfallSensors.map((sensor) => (
                  <div
                    key={sensor.id}
                    className={`p-3 rounded-lg border cursor-pointer hover:shadow-md transition-shadow ${
                      selectedSensor?.id === sensor.id ? 'bg-blue-50 border-blue-300' : 'bg-white'
                    }`}
                    onClick={() => onSensorSelect(sensor)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="font-medium text-sm">{sensor.name}</span>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            sensor.status === 'critical' ? 'bg-red-100 text-red-800' :
                            sensor.status === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {sensor.status?.toUpperCase()}
                          </span>
                        </div>
                        <div className="text-xs text-gray-600">
                          {sensor.intensity?.toFixed(1)} mm/h
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bio Sensors */}
            <div>
              <h3 className="font-semibold text-gray-800 mb-3 flex items-center text-sm">
                <Droplets className="w-4 h-4 mr-2" />
                Bio Sensors ({drainageSensors.length})
              </h3>
              <div className="space-y-2">
                {drainageSensors.map((sensor) => (
                  <div
                    key={sensor.id}
                    className={`p-3 rounded-lg border cursor-pointer hover:shadow-md transition-shadow ${
                      selectedSensor?.id === sensor.id ? 'bg-blue-50 border-blue-300' : 'bg-white'
                    }`}
                    onClick={() => onSensorSelect(sensor)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          <span className="font-medium text-sm">{sensor.name}</span>
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            sensor.status === 'critical' ? 'bg-red-100 text-red-800' :
                            sensor.status === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {sensor.status?.toUpperCase()}
                          </span>
                        </div>
                        <div className="text-xs text-gray-600 space-y-1">
                          <div>Level: {sensor.waterLevel?.toFixed(1)} ft</div>
                          <div>Flow: {sensor.flowSpeed?.toFixed(1)} m/s</div>
                          <div>Pressure: {sensor.pressure?.toFixed(1)} kPa</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="p-4">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center text-sm">
              <AlertTriangle className="w-4 h-4 mr-2" />
              Live Alerts ({alerts.length})
            </h3>
            
            {alerts.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No active alerts</p>
              </div>
            ) : (
              <div className="space-y-2">
                {alerts.slice(-8).map((alert) => (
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
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsPanel;
