import React, { useState, useEffect } from 'react';
import { CloudRain, Droplets, AlertTriangle, Activity } from 'lucide-react';

const SimpleMapPanel = ({ rainfallSensors, drainageSensors, simulationStatus, onSensorSelect, selectedSensor }) => {
  const [floodOverlay, setFloodOverlay] = useState(null);

  // Default center (Karnataka, India)
  const center = [13.0, 75.0];
  const zoom = 10;

  // Generate flood overlay based on sensor data
  useEffect(() => {
    if (drainageSensors.length > 0) {
      const floodAreas = drainageSensors.map(sensor => {
        const radius = Math.max(100, Math.min(1000, (sensor.waterLevel - 9.5) * 200));
        const opacity = Math.min(0.6, (sensor.waterLevel - 9.5) / 5);
        
        return {
          center: [sensor.lat, sensor.lng],
          radius: radius,
          color: sensor.waterLevel > 13 ? '#EF4444' : sensor.waterLevel > 11 ? '#F59E0B' : '#3B82F6',
          opacity: opacity,
          waterLevel: sensor.waterLevel
        };
      });
      
      setFloodOverlay(floodAreas);
    }
  }, [drainageSensors]);

  const getSensorStatusColor = (status) => {
    switch (status) {
      case 'critical': return 'text-red-600';
      case 'warning': return 'text-yellow-600';
      default: return 'text-green-600';
    }
  };

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}:${mins.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-full w-full relative bg-gray-100">
      {/* Placeholder for map - will show sensor data in a grid */}
      <div className="p-4">
        <h2 className="text-xl font-bold mb-4">Sensor Network Overview</h2>
        
        {/* Rainfall Sensors */}
        <div className="mb-6">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
            <CloudRain className="w-4 h-4 mr-2" />
            Rainfall Sensors ({rainfallSensors.length})
          </h3>
          <div className="grid grid-cols-2 gap-3">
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
        <div className="mb-6">
          <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
            <Droplets className="w-4 h-4 mr-2" />
            Bio Sensors ({drainageSensors.length})
          </h3>
          <div className="grid grid-cols-2 gap-3">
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

        {/* Simulation Status */}
        {simulationStatus.isRunning && (
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <h3 className="font-semibold text-gray-800 mb-2">Simulation Status</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Time:</span>
                <span className="font-medium">{formatTime(simulationStatus.currentTime)}</span>
              </div>
              <div className="flex justify-between">
                <span>Duration:</span>
                <span className="font-medium">{formatTime(simulationStatus.duration)}</span>
              </div>
              <div className="flex justify-between">
                <span>Speed:</span>
                <span className="font-medium">{simulationStatus.timeSpeed}x</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${simulationStatus.progress}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SimpleMapPanel;


