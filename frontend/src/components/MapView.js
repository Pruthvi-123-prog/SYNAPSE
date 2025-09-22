import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Polyline, CircleMarker, Popup, Marker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CloudRain, Droplets, AlertTriangle } from 'lucide-react';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const MapView = ({ segments, drains, currentSimulation, onSegmentClick }) => {
  const mapRef = useRef();
  const [simulationResults, setSimulationResults] = useState([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [rainfallSensors, setRainfallSensors] = useState([]);
  const [drainageSensors, setDrainageSensors] = useState([]);

  // Default center (Karnataka, India - where sensors are located)
  const center = [13.0, 75.0];
  const zoom = 10;

  useEffect(() => {
    if (currentSimulation) {
      loadSimulationResults(currentSimulation);
    }
  }, [currentSimulation]);

  useEffect(() => {
    loadSensorData();
    setupWebSocket();
    
    return () => {
      // Cleanup WebSocket connection
      if (window.sensorWebSocket) {
        window.sensorWebSocket.disconnect();
      }
    };
  }, []);

  const loadSensorData = async () => {
    try {
      const { getRainfallSensors, getDrainageSensors } = await import('../services/api');
      const [rainfall, drainage] = await Promise.all([
        getRainfallSensors(),
        getDrainageSensors()
      ]);
      setRainfallSensors(rainfall);
      setDrainageSensors(drainage);
    } catch (error) {
      console.error('Error loading sensor data:', error);
    }
  };

  const setupWebSocket = async () => {
    const sensorWebSocket = (await import('../services/websocket')).default;
    window.sensorWebSocket = sensorWebSocket;
    
    sensorWebSocket.connect();
    
    sensorWebSocket.addListener('sensor_update', (data) => {
      setRainfallSensors(data.rainfall || []);
      setDrainageSensors(data.drainage || []);
    });
  };

  const loadSimulationResults = async (simulationId) => {
    try {
      const { getSimulationResults } = await import('../services/api');
      const results = await getSimulationResults(simulationId);
      setSimulationResults(results);
    } catch (error) {
      console.error('Error loading simulation results:', error);
    }
  };

  const getRiskColor = (riskLevel, waterDepth = 0) => {
    if (waterDepth > 25) return '#7C2D12'; // critical - dark red
    if (waterDepth > 15) return '#EF4444'; // high - red
    if (waterDepth > 5) return '#F59E0B';  // medium - yellow
    return '#10B981'; // low - green
  };

  const getRiskOpacity = (waterDepth) => {
    if (waterDepth === 0) return 0.3;
    return Math.min(0.9, 0.3 + (waterDepth / 30) * 0.6);
  };

  const getSensorIcon = (type, status) => {
    const color = status === 'critical' ? '#EF4444' : status === 'warning' ? '#F59E0B' : '#10B981';
    const icon = type === 'rainfall' ? '🌧️' : '💧';
    
    return L.divIcon({
      html: `<div style="
        background: ${color};
        border: 2px solid white;
        border-radius: 50%;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.3);
      ">${icon}</div>`,
      className: 'sensor-marker',
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });
  };

  const getSensorStatusColor = (status) => {
    switch (status) {
      case 'critical': return 'text-red-600';
      case 'warning': return 'text-yellow-600';
      default: return 'text-green-600';
    }
  };

  const getSegmentStyle = (segment) => {
    const result = simulationResults.find(r => r.roadSegmentId === segment.id);
    const waterDepth = result ? result.waterDepth : 0;
    
    return {
      color: getRiskColor(result?.riskLevel, waterDepth),
      weight: Math.max(3, 3 + waterDepth / 5),
      opacity: getRiskOpacity(waterDepth),
    };
  };

  const parseGeometry = (geometryString) => {
    try {
      return JSON.parse(geometryString);
    } catch {
      return [];
    }
  };

  const handleSegmentClick = (segment) => {
    if (onSegmentClick) {
      onSegmentClick(segment);
    }
  };

  const startAnimation = () => {
    if (simulationResults.length === 0) return;
    
    setIsAnimating(true);
    let time = 0;
    const maxTime = Math.max(...simulationResults.map(r => r.timestamp ? new Date(r.timestamp).getTime() : 0));
    
    const animate = () => {
      setCurrentTime(time);
      time += 1000; // 1 second steps
      
      if (time <= maxTime) {
        setTimeout(animate, 100);
      } else {
        setIsAnimating(false);
      }
    };
    
    animate();
  };

  return (
    <div className="h-full w-full relative">
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        ref={mapRef}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        {/* Road Segments */}
        {segments.map((segment) => {
          const geometry = parseGeometry(segment.geometry);
          if (geometry.length < 2) return null;

          return (
            <Polyline
              key={segment.id}
              positions={geometry}
              pathOptions={getSegmentStyle(segment)}
              eventHandlers={{
                click: () => handleSegmentClick(segment),
              }}
            >
              <Popup>
                <div className="p-2">
                  <h3 className="font-semibold text-gray-800">{segment.name}</h3>
                  <div className="mt-2 space-y-1 text-sm">
                    <p><span className="font-medium">Slope:</span> {segment.slope}%</p>
                    <p><span className="font-medium">Width:</span> {segment.width}m</p>
                    <p><span className="font-medium">Impervious:</span> {segment.imperviousness}%</p>
                    <p><span className="font-medium">Criticality:</span> {segment.criticality}</p>
                    {simulationResults.length > 0 && (
                      <p className="text-blue-600">
                        <span className="font-medium">Water Depth:</span> {
                          simulationResults.find(r => r.roadSegmentId === segment.id)?.waterDepth?.toFixed(1) || 0
                        } cm
                      </p>
                    )}
                  </div>
                </div>
              </Popup>
            </Polyline>
          );
        })}

        {/* Drain Nodes */}
        {drains.map((drain) => {
          const location = parseGeometry(drain.location);
          if (location.length !== 2) return null;

          return (
            <CircleMarker
              key={drain.id}
              center={[location[1], location[0]]} // Note: lat, lng order
              radius={8}
              pathOptions={{
                color: drain.isBlocked ? '#EF4444' : '#3B82F6',
                fillColor: drain.isBlocked ? '#FEE2E2' : '#DBEAFE',
                fillOpacity: 0.8,
                weight: 2,
              }}
            >
              <Popup>
                <div className="p-2">
                  <h3 className="font-semibold text-gray-800">{drain.name}</h3>
                  <div className="mt-2 space-y-1 text-sm">
                    <p><span className="font-medium">Capacity:</span> {drain.capacity} L/s</p>
                    <p className={drain.isBlocked ? 'text-red-600' : 'text-green-600'}>
                      <span className="font-medium">Status:</span> {drain.isBlocked ? 'Blocked' : 'Clear'}
                    </p>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}

        {/* Rainfall Sensors */}
        {rainfallSensors.map((sensor) => (
          <Marker
            key={sensor.id}
            position={[sensor.lat, sensor.lng]}
            icon={getSensorIcon('rainfall', sensor.status)}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold text-gray-800 flex items-center">
                  <CloudRain className="w-4 h-4 mr-2" />
                  {sensor.name}
                </h3>
                <div className="mt-2 space-y-1 text-sm">
                  <p><span className="font-medium">Intensity:</span> {sensor.intensity?.toFixed(1)} mm/h</p>
                  <p className={getSensorStatusColor(sensor.status)}>
                    <span className="font-medium">Status:</span> {sensor.status?.toUpperCase()}
                  </p>
                  <p className="text-gray-500 text-xs">
                    Last updated: {new Date(sensor.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Bio Sensors */}
        {drainageSensors.map((sensor) => (
          <Marker
            key={sensor.id}
            position={[sensor.lat, sensor.lng]}
            icon={getSensorIcon('drainage', sensor.status)}
          >
            <Popup>
              <div className="p-2">
                <h3 className="font-semibold text-gray-800 flex items-center">
                  <Droplets className="w-4 h-4 mr-2" />
                  {sensor.name}
                </h3>
                <div className="mt-2 space-y-1 text-sm">
                  <p><span className="font-medium">Water Level:</span> {sensor.waterLevel?.toFixed(1)} ft</p>
                  <p><span className="font-medium">Flow Speed:</span> {sensor.flowSpeed?.toFixed(1)} m/s</p>
                  <p><span className="font-medium">Pressure:</span> {sensor.pressure?.toFixed(1)} kPa</p>
                  <p className={getSensorStatusColor(sensor.status)}>
                    <span className="font-medium">Status:</span> {sensor.status?.toUpperCase()}
                  </p>
                  <p className="text-gray-500 text-xs">
                    Last updated: {new Date(sensor.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Animation Controls */}
      {simulationResults.length > 0 && (
        <div className="absolute top-4 left-4 bg-white p-4 rounded-lg shadow-lg">
          <h3 className="font-semibold text-gray-800 mb-2">Simulation Controls</h3>
          <div className="space-y-2">
            <button
              onClick={startAnimation}
              disabled={isAnimating}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white px-3 py-1 rounded text-sm"
            >
              {isAnimating ? 'Animating...' : 'Animate Flood'}
            </button>
            <div className="text-xs text-gray-600">
              Time: {new Date(currentTime).toLocaleTimeString()}
            </div>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white p-4 rounded-lg shadow-lg">
        <h3 className="font-semibold text-gray-800 mb-2">Risk Levels</h3>
        <div className="space-y-1 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-1 bg-green-500"></div>
            <span>Low (0-5cm)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-1 bg-yellow-500"></div>
            <span>Medium (5-15cm)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-1 bg-red-500"></div>
            <span>High (15-25cm)</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-1 bg-red-800"></div>
            <span>Critical (25cm+)</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MapView;
