import React, { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import MapPanel from './MapPanel';
import SimpleMapPanel from './SimpleMapPanel';
import ImperativeMap from './ImperativeMap';
import AnalyticsPanel from './AnalyticsPanel';
import SimulationControls from './SimulationControls';
import ErrorBoundary from './ErrorBoundary';
import { getRainfallSensors, getDrainageSensors, getSimulationStatus } from '../services/api';
import LiveDashboard from './LiveDashboard';
import sensorWebSocket from '../services/websocket';

const MainLayout = () => {
  const [rainfallSensors, setRainfallSensors] = useState([]);
  const [drainageSensors, setDrainageSensors] = useState([]);
  const [simulationStatus, setSimulationStatus] = useState({
    isRunning: false,
    isPaused: false,
    currentTime: 0,
    duration: 0,
    progress: 0,
    timeSpeed: 1,
    rainfallIntensity: 0
  });
  const [selectedSensor, setSelectedSensor] = useState(null);
  const [activeTab, setActiveTab] = useState('map'); // map | dashboard
  const [useSimpleMap, setUseSimpleMap] = useState(false);

  useEffect(() => {
    loadInitialData();
    
    // Try WebSocket first, fallback to polling
    try {
      setupWebSocket();
    } catch (error) {
      console.log('WebSocket not available, using polling fallback');
      // Fallback to polling every 5 seconds
      const pollInterval = setInterval(() => {
        loadInitialData();
      }, 5000);
      
      return () => {
        clearInterval(pollInterval);
      };
    }
    
    return () => {
      try {
        sensorWebSocket.disconnect();
      } catch (error) {
        console.log('WebSocket cleanup error:', error);
      }
    };
  }, []);

  const loadInitialData = async () => {
    try {
      const [rainfallData, drainageData, statusData] = await Promise.all([
        getRainfallSensors(),
        getDrainageSensors(),
        getSimulationStatus()
      ]);
      
      setRainfallSensors(rainfallData);
      setDrainageSensors(drainageData);
      setSimulationStatus(statusData);
    } catch (error) {
      console.error('Error loading initial data:', error);
    }
  };

  const setupWebSocket = () => {
    try {
      sensorWebSocket.connect();
      
      sensorWebSocket.addListener('sensor_update', (data) => {
        setRainfallSensors(data.rainfall || []);
        setDrainageSensors(data.drainage || []);
        
        // Update simulation status from sensor data
        if (data.rainfall && data.rainfall.length > 0) {
          const firstSensor = data.rainfall[0];
          setSimulationStatus(prev => ({
            ...prev,
            currentTime: firstSensor.simulationTime || 0,
            progress: firstSensor.simulationProgress || 0
          }));
        }
      });
    } catch (error) {
      console.error('WebSocket setup error:', error);
    }
  };

  const handleSensorSelect = (sensor) => {
    setSelectedSensor(sensor);
  };

  const handleSimulationUpdate = (newStatus) => {
    setSimulationStatus(prev => ({ ...prev, ...newStatus }));
  };

  return (
    <div className="h-screen flex bg-gray-100">
      <Toaster position="top-right" />
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Rain Simulation */}
        <div className="lg:col-span-3 bg-white border-r flex flex-col">
          <div className="p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
            <h2 className="text-lg font-semibold text-gray-800">Rainfall Simulation</h2>
            <p className="text-xs text-gray-600 mt-1">Configure and run scenarios</p>
          </div>
          <div className="p-3 flex-1 overflow-y-auto">
            <SimulationControls 
              simulationStatus={simulationStatus}
              onSimulationUpdate={handleSimulationUpdate}
            />
            <div className="mt-4 text-sm space-y-2">
              <div className="flex justify-between">
                <span>Total Rainfall Sensors</span>
                <span className="font-medium">{rainfallSensors.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Total Bio Sensors</span>
                <span className="font-medium">{drainageSensors.length}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Middle: Map */}
        <div className="lg:col-span-6 relative min-h-0">
          {useSimpleMap ? (
            <SimpleMapPanel
              rainfallSensors={rainfallSensors}
              drainageSensors={drainageSensors}
              simulationStatus={simulationStatus}
              onSensorSelect={handleSensorSelect}
              selectedSensor={selectedSensor}
            />
          ) : (
            <ErrorBoundary>
              <ImperativeMap
                rainfallSensors={rainfallSensors}
                drainageSensors={drainageSensors}
                onSensorSelect={handleSensorSelect}
              />
            </ErrorBoundary>
          )}
          <button
            onClick={() => setUseSimpleMap(!useSimpleMap)}
            className="absolute top-4 right-4 bg-white p-2 rounded-lg shadow-lg hover:bg-gray-50 transition-colors"
            title={useSimpleMap ? "Switch to Map View" : "Switch to Simple View"}
          >
            {useSimpleMap ? "🗺️" : "📋"}
          </button>
        </div>

        {/* Right: Analysis (four graphs) */}
        <div className="lg:col-span-3 bg-white border-l min-h-0 flex flex-col">
          <div className="p-4 border-b">
            <h2 className="text-lg font-semibold text-gray-800">Analysis</h2>
          </div>
          <div className="flex-1 overflow-y-auto">
            <div className="p-2">
              <LiveDashboard 
                running={simulationStatus.isRunning}
                isPaused={simulationStatus.isPaused}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainLayout;
