import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { CloudRain, Droplets, AlertTriangle, Activity } from 'lucide-react';

// Fix for default markers in react-leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const MapPanel = ({ rainfallSensors, drainageSensors, simulationStatus, onSensorSelect, selectedSensor }) => {
  const [floodOverlay, setFloodOverlay] = useState(null);
  const [hasFitOnce, setHasFitOnce] = useState(false);

  // Default center (Karnataka, India)
  const center = [13.0, 75.0];
  const zoom = 10;

  // Create custom icons for sensors
  const createSensorIcon = (type, status, isSelected = false) => {
    const colors = {
      normal: '#10B981',
      warning: '#F59E0B', 
      critical: '#EF4444'
    };
    
    const icons = {
      rainfall: '🌧️',
      drainage: '💧'
    };
    
    const color = colors[status] || colors.normal;
    const icon = icons[type] || '📍';
    const size = isSelected ? 40 : 30;
    const borderWidth = isSelected ? 4 : 2;
    
    return L.divIcon({
      html: `<div style="
        background: ${color};
        border: ${borderWidth}px solid white;
        border-radius: 50%;
        width: ${size}px;
        height: ${size}px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${isSelected ? 20 : 16}px;
        box-shadow: 0 4px 8px rgba(0,0,0,0.3);
        z-index: ${isSelected ? 1000 : 500};
      ">${icon}</div>`,
      className: 'sensor-marker',
      iconSize: [size, size],
      iconAnchor: [size/2, size/2]
    });
  };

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
    <div className="h-full w-full relative">
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: '100%', width: '100%' }}
        whenCreated={(map) => {
          if (!hasFitOnce) {
            const latlngs = [
              ...rainfallSensors.map(s => [s.lat, s.lng]),
              ...drainageSensors.map(s => [s.lat, s.lng])
            ];
            if (latlngs.length > 0) {
              const bounds = L.latLngBounds(latlngs.map(([lat, lng]) => L.latLng(lat, lng)));
              map.fitBounds(bounds.pad(0.15), { animate: false });
              if (map.getZoom() > 17) map.setZoom(17);
              setHasFitOnce(true);
            }
          }
        }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        />

        {/* Flood Overlay Layer */}
        {floodOverlay && floodOverlay.map((area, index) => (
          <CircleMarker
            key={`flood-${index}`}
            center={area.center}
            radius={area.radius}
            pathOptions={{
              color: area.color,
              fillColor: area.color,
              fillOpacity: area.opacity,
              weight: 2,
              opacity: area.opacity
            }}
            interactive={false}
          />
        ))}

        {/* Rainfall Sensors Layer */}
        {rainfallSensors.map((sensor) => (
          <Marker
            key={sensor.id}
            position={[sensor.lat, sensor.lng]}
            icon={createSensorIcon('rainfall', sensor.status, selectedSensor?.id === sensor.id)}
            eventHandlers={{
              click: () => onSensorSelect(sensor)
            }}
          >
            <Popup>
              <div className="p-3 min-w-[200px]">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-gray-800 flex items-center">
                    <CloudRain className="w-4 h-4 mr-2" />
                    {sensor.name}
                  </h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    sensor.status === 'critical' ? 'bg-red-100 text-red-800' :
                    sensor.status === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {sensor.status?.toUpperCase()}
                  </span>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Intensity:</span>
                    <span className="font-medium text-blue-600">
                      {sensor.intensity?.toFixed(1)} mm/h
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">Simulation Time:</span>
                    <span className="font-medium">
                      {formatTime(sensor.simulationTime || 0)}
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">Progress:</span>
                    <span className="font-medium">
                      {(sensor.simulationProgress || 0).toFixed(1)}%
                    </span>
                  </div>
                  
                  <div className="text-xs text-gray-500">
                    Last updated: {new Date(sensor.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Bio Sensors Layer */}
        {drainageSensors.map((sensor) => (
          <Marker
            key={sensor.id}
            position={[sensor.lat, sensor.lng]}
            icon={createSensorIcon('drainage', sensor.status, selectedSensor?.id === sensor.id)}
            eventHandlers={{
              click: () => onSensorSelect(sensor)
            }}
          >
            <Popup>
              <div className="p-3 min-w-[200px]">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-gray-800 flex items-center">
                    <Droplets className="w-4 h-4 mr-2" />
                    {sensor.name}
                  </h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    sensor.status === 'critical' ? 'bg-red-100 text-red-800' :
                    sensor.status === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {sensor.status?.toUpperCase()}
                  </span>
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Water Level:</span>
                    <span className={`font-medium ${
                      sensor.waterLevel > 13 ? 'text-red-600' :
                      sensor.waterLevel > 11 ? 'text-yellow-600' :
                      'text-green-600'
                    }`}>
                      {sensor.waterLevel?.toFixed(1)} ft
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">Flow Speed:</span>
                    <span className="font-medium text-blue-600">
                      {sensor.flowSpeed?.toFixed(1)} m/s
                    </span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-gray-600">Pressure:</span>
                    <span className="font-medium text-purple-600">
                      {sensor.pressure?.toFixed(1)} kPa
                    </span>
                  </div>
                  
                  <div className="text-xs text-gray-500">
                    Last updated: {new Date(sensor.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Map Controls Overlay */}
      <div className="absolute top-4 left-4 bg-white p-4 rounded-lg shadow-lg">
        <h3 className="font-semibold text-gray-800 mb-2">Map Layers</h3>
        <div className="space-y-2 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
            <span>Flood Overlay</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <span>Rainfall Sensors</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
            <span>Bio Sensors</span>
          </div>
        </div>
      </div>

      {/* Simulation Status Overlay */}
      {simulationStatus.isRunning && (
        <div className="absolute top-4 right-4 bg-white p-4 rounded-lg shadow-lg">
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
  );
};

export default MapPanel;
