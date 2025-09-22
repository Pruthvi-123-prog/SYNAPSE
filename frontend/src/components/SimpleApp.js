import React, { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { CloudRain, Droplets, AlertTriangle, Activity, Play, Pause, Square } from 'lucide-react';

const SimpleApp = () => {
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
  // Optimizer state
  const [budget, setBudget] = useState(4);
  const [optimizerResult, setOptimizerResult] = useState(null); // { selected, before, after }
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [rainfallIntensity, setRainfallIntensity] = useState(25);
  const [duration, setDuration] = useState(6);
  const [timeSpeed, setTimeSpeed] = useState(1);

  useEffect(() => {
    loadInitialData();
    
    // Poll for data every 5 seconds
    const pollInterval = setInterval(() => {
      loadInitialData();
    }, 5000);
    
    return () => clearInterval(pollInterval);
  }, []);

  const loadInitialData = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/sensors');
      if (response.ok) {
        const data = await response.json();
        setRainfallSensors(data.rainfall || []);
        setDrainageSensors(data.drainage || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const runOptimizer = async () => {
    try {
      setIsOptimizing(true);
      const res = await fetch('http://localhost:5000/api/optimizer/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ budget })
      });
      if (!res.ok) throw new Error('Optimizer failed');
      const data = await res.json();
      setOptimizerResult(data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsOptimizing(false);
    }
  };

  const applyActions = async () => {
    try {
      if (!optimizerResult || !optimizerResult.selected?.length) return;
      const actions = optimizerResult.selected.map(a => a.id);
      const res = await fetch('http://localhost:5000/api/optimizer/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actions })
      });
      if (!res.ok) throw new Error('Apply failed');
      // Refresh data after applying
      await loadInitialData();
    } catch (e) {
      console.error(e);
    }
  };

  const runSimulation = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/simulation/run', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          rainfallIntensity,
          duration: duration * 60,
          timeSpeed
        }),
      });
      
      if (response.ok) {
        setSimulationStatus(prev => ({
          ...prev,
          isRunning: true,
          duration: duration * 60,
          timeSpeed,
          rainfallIntensity
        }));
      }
    } catch (error) {
      console.error('Simulation error:', error);
    }
  };

  const togglePause = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/simulation/toggle-pause', {
        method: 'POST',
      });
      
      if (response.ok) {
        const data = await response.json();
        setSimulationStatus(prev => ({
          ...prev,
          isPaused: data.isPaused
        }));
      }
    } catch (error) {
      console.error('Toggle pause error:', error);
    }
  };

  const stopSimulation = async () => {
    try {
      await fetch('http://localhost:5000/api/simulation/reset', {
        method: 'POST',
      });
      
      setSimulationStatus(prev => ({
        ...prev,
        isRunning: false,
        isPaused: false,
        currentTime: 0,
        progress: 0
      }));
    } catch (error) {
      console.error('Stop simulation error:', error);
    }
  };

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}:${mins.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'critical': return 'bg-red-100 text-red-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-green-100 text-green-800';
    }
  };

  const computeKpis = () => {
    // Exposure proxy
    const exposure = drainageSensors.reduce((sum, s) => {
      const over = Math.max(0, (s.waterLevel || 0) - 9.5);
      return sum + over * over;
    }, 0);
    const floodedCount = drainageSensors.filter(s => (s.waterLevel || 0) > 11).length;
    const criticalCount = drainageSensors.filter(s => (s.waterLevel || 0) > 13).length;
    return { exposure, floodedCount, criticalCount };
  };

  const kpis = computeKpis();

  return (
    <div className="h-screen flex bg-gray-100">
      <Toaster position="top-right" />
      
      {/* Left Panel - Sensor Data */}
      <div className="flex-1 p-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">
            🌊 Waterlogging Monitor
          </h1>
          <p className="text-gray-600">Smart Urban Flood Risk Assessment</p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="text-xs text-gray-500">Exposure Index</div>
            <div className="text-xl font-bold text-blue-600">{kpis.exposure.toFixed(1)}</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="text-xs text-gray-500">Flooded Drains (WL &gt; 11ft)</div>
            <div className="text-xl font-bold text-orange-600">{kpis.floodedCount}</div>
          </div>
          <div className="bg-white p-4 rounded-lg shadow-sm">
            <div className="text-xs text-gray-500">Critical Drains (WL &gt; 13ft)</div>
            <div className="text-xl font-bold text-red-600">{kpis.criticalCount}</div>
          </div>
        </div>

        {/* Simulation Controls */}
        <div className="bg-white p-4 rounded-lg shadow-sm mb-6">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center">
            <CloudRain className="w-4 h-4 mr-2" />
            Rainfall Simulation
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rainfall Intensity: {rainfallIntensity} mm/h
              </label>
              <input
                type="range"
                min="0"
                max="100"
                value={rainfallIntensity}
                onChange={(e) => setRainfallIntensity(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                disabled={simulationStatus.isRunning}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Duration: {duration} hours
              </label>
              <input
                type="range"
                min="1"
                max="12"
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                disabled={simulationStatus.isRunning}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Speed: {timeSpeed}x
              </label>
              <div className="flex space-x-1">
                {[1, 5, 10, 20].map((speed) => (
                  <button
                    key={speed}
                    onClick={() => setTimeSpeed(speed)}
                    className={`flex-1 px-2 py-1 text-xs rounded ${
                      timeSpeed === speed
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                    disabled={simulationStatus.isRunning}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex space-x-2">
            {!simulationStatus.isRunning ? (
              <button
                onClick={runSimulation}
                className="flex items-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
              >
                <Play className="w-4 h-4 mr-2" />
                Start Simulation
              </button>
            ) : (
              <>
                <button
                  onClick={togglePause}
                  className="flex items-center px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-medium transition-colors"
                >
                  {simulationStatus.isPaused ? (
                    <>
                      <Play className="w-4 h-4 mr-2" />
                      Resume
                    </>
                  ) : (
                    <>
                      <Pause className="w-4 h-4 mr-2" />
                      Pause
                    </>
                  )}
                </button>
                
                <button
                  onClick={stopSimulation}
                  className="flex items-center px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                >
                  <Square className="w-4 h-4 mr-2" />
                  Stop
                </button>
              </>
            )}
          </div>

          {simulationStatus.isRunning && (
            <div className="mt-4 p-3 bg-gray-50 rounded-lg">
              <div className="flex justify-between text-sm mb-2">
                <span>Progress: {(simulationStatus.progress || 0).toFixed(1)}%</span>
                <span>Time: {formatTime(simulationStatus.currentTime || 0)}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${simulationStatus.progress || 0}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {/* Sensor Data + Optimizer */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Rainfall Sensors */}
          <div className="bg-white p-4 rounded-lg shadow-sm lg:col-span-1">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
              <CloudRain className="w-4 h-4 mr-2" />
              Rainfall Sensors ({rainfallSensors.length})
            </h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {rainfallSensors.map((sensor) => (
                <div
                  key={sensor.id}
                  className={`p-3 rounded-lg border cursor-pointer hover:shadow-md transition-shadow ${
                    selectedSensor?.id === sensor.id ? 'bg-blue-50 border-blue-300' : 'bg-gray-50'
                  }`}
                  onClick={() => setSelectedSensor(sensor)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-sm">{sensor.name}</span>
                        <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(sensor.status)}`}>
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
          <div className="bg-white p-4 rounded-lg shadow-sm lg:col-span-1">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
              <Droplets className="w-4 h-4 mr-2" />
              Bio Sensors ({drainageSensors.length})
            </h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {drainageSensors.map((sensor) => (
                <div
                  key={sensor.id}
                  className={`p-3 rounded-lg border cursor-pointer hover:shadow-md transition-shadow ${
                    selectedSensor?.id === sensor.id ? 'bg-blue-50 border-blue-300' : 'bg-gray-50'
                  }`}
                  onClick={() => setSelectedSensor(sensor)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="font-medium text-sm">{sensor.name}</span>
                        <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(sensor.status)}`}>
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

          {/* Optimizer Panel */}
          <div className="bg-white p-4 rounded-lg shadow-sm lg:col-span-1">
            <h3 className="font-semibold text-gray-800 mb-3">Optimizer</h3>
            <div className="mb-3">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Budget (crew-hours): {budget}
              </label>
              <input
                type="range"
                min="1"
                max="12"
                value={budget}
                onChange={(e) => setBudget(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            <div className="flex space-x-2 mb-3">
              <button
                onClick={runOptimizer}
                disabled={isOptimizing}
                className={`px-3 py-2 rounded text-white ${isOptimizing ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}`}
              >
                {isOptimizing ? 'Optimizing...' : 'Run Optimizer'}
              </button>
              <button
                onClick={applyActions}
                disabled={!optimizerResult || !optimizerResult.selected?.length}
                className={`px-3 py-2 rounded text-white ${!optimizerResult ? 'bg-gray-400' : 'bg-green-600 hover:bg-green-700'}`}
              >
                Apply Actions
              </button>
            </div>

            {optimizerResult && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="bg-gray-50 p-2 rounded">
                    <div className="text-gray-500">Before Exposure</div>
                    <div className="font-bold">{optimizerResult.before.toFixed(1)}</div>
                  </div>
                  <div className="bg-gray-50 p-2 rounded">
                    <div className="text-gray-500">After Exposure</div>
                    <div className="font-bold">{optimizerResult.after.toFixed(1)}</div>
                  </div>
                  <div className="bg-gray-50 p-2 rounded">
                    <div className="text-gray-500">Reduction</div>
                    <div className="font-bold text-green-600">{Math.max(0, optimizerResult.before - optimizerResult.after).toFixed(1)}</div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Recommended Actions</h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {optimizerResult.selected.length === 0 && (
                      <div className="text-sm text-gray-500">No actions within budget.</div>
                    )}
                    {optimizerResult.selected.map((a) => (
                      <div key={a.id} className="p-2 border rounded text-sm">
                        <div className="font-medium">{a.label}</div>
                        <div className="flex justify-between text-xs text-gray-600 mt-1">
                          <span>Type: {a.type}</span>
                          <span>Cost: {a.cost}</span>
                          <span>Benefit: {a.benefit.toFixed(2)}</span>
                          <span>Score: {(a.score || 0).toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Panel - Selected Sensor Details */}
      {selectedSensor && (
        <div className="w-80 bg-white shadow-lg p-4">
          <h3 className="font-semibold text-gray-800 mb-4">
            {selectedSensor.name}
          </h3>
          
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Status:</span>
              <span className={`px-2 py-1 rounded-full text-xs ${getStatusColor(selectedSensor.status)}`}>
                {selectedSensor.status?.toUpperCase()}
              </span>
            </div>
            
            {selectedSensor.intensity !== undefined && (
              <div className="flex justify-between">
                <span className="text-gray-600">Intensity:</span>
                <span className="font-medium">{selectedSensor.intensity?.toFixed(1)} mm/h</span>
              </div>
            )}
            
            {selectedSensor.waterLevel !== undefined && (
              <div className="flex justify-between">
                <span className="text-gray-600">Water Level:</span>
                <span className="font-medium">{selectedSensor.waterLevel?.toFixed(1)} ft</span>
              </div>
            )}
            
            {selectedSensor.flowSpeed !== undefined && (
              <div className="flex justify-between">
                <span className="text-gray-600">Flow Speed:</span>
                <span className="font-medium">{selectedSensor.flowSpeed?.toFixed(1)} m/s</span>
              </div>
            )}
            
            {selectedSensor.pressure !== undefined && (
              <div className="flex justify-between">
                <span className="text-gray-600">Pressure:</span>
                <span className="font-medium">{selectedSensor.pressure?.toFixed(1)} kPa</span>
              </div>
            )}
            
            <div className="text-xs text-gray-500">
              Last updated: {new Date(selectedSensor.timestamp).toLocaleTimeString()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SimpleApp;
