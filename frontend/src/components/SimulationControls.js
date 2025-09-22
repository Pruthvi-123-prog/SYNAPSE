import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, CloudRain, Clock, Zap, Square } from 'lucide-react';
import { runSimulation, togglePause, setSimulationSpeed, resetSimulation } from '../services/api';
import toast from 'react-hot-toast';

const SimulationControls = ({ simulationStatus, onSimulationUpdate }) => {
  const [rainfallIntensity, setRainfallIntensity] = useState(25);
  const [duration, setDuration] = useState(6);
  const [timeSpeed, setTimeSpeed] = useState(1);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    setIsRunning(simulationStatus.isRunning);
  }, [simulationStatus.isRunning]);

  const handleRunSimulation = async () => {
    if (isRunning) return;

    try {
      const durationMinutes = duration * 60; // Convert hours to minutes
      await runSimulation(rainfallIntensity, durationMinutes, timeSpeed);
      
      onSimulationUpdate({
        isRunning: true,
        isPaused: false,
        duration: durationMinutes,
        timeSpeed: timeSpeed,
        rainfallIntensity: rainfallIntensity
      });
      
      toast.success('Simulation started!');
    } catch (error) {
      console.error('Simulation error:', error);
      toast.error('Failed to start simulation');
    }
  };

  const handleTogglePause = async () => {
    try {
      const response = await togglePause();
      onSimulationUpdate({ isPaused: response.isPaused });
      
      if (response.isPaused) {
        toast.success('Simulation paused');
      } else {
        toast.success('Simulation resumed');
      }
    } catch (error) {
      console.error('Toggle pause error:', error);
      toast.error('Failed to toggle simulation');
    }
  };

  const handleStopSimulation = async () => {
    try {
      await resetSimulation();
      onSimulationUpdate({
        isRunning: false,
        isPaused: false,
        currentTime: 0,
        progress: 0
      });
      toast.success('Simulation stopped');
    } catch (error) {
      console.error('Stop simulation error:', error);
      toast.error('Failed to stop simulation');
    }
  };

  const handleSpeedChange = async (speed) => {
    try {
      await setSimulationSpeed(speed);
      setTimeSpeed(speed);
      onSimulationUpdate({ timeSpeed: speed });
      toast.success(`Speed set to ${speed}x`);
    } catch (error) {
      console.error('Speed change error:', error);
      toast.error('Failed to change speed');
    }
  };

  const getIntensityLabel = (intensity) => {
    if (intensity < 10) return 'Light Rain';
    if (intensity < 25) return 'Moderate Rain';
    if (intensity < 50) return 'Heavy Rain';
    if (intensity < 75) return 'Very Heavy Rain';
    return 'Extreme Rain';
  };

  const getIntensityColor = (intensity) => {
    if (intensity < 10) return 'text-green-600';
    if (intensity < 25) return 'text-yellow-600';
    if (intensity < 50) return 'text-orange-600';
    if (intensity < 75) return 'text-red-600';
    return 'text-red-800';
  };

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}:${mins.toString().padStart(2, '0')}`;
  };

  return (
    <div className="p-4 border-b bg-gradient-to-r from-blue-50 to-indigo-50">
      <div className="mb-4">
        <h3 className="font-semibold text-gray-800 mb-3 flex items-center text-sm">
          <CloudRain className="w-4 h-4 mr-2" />
          Rainfall Simulation
        </h3>
        
        {/* Rainfall Intensity */}
        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Rainfall Intensity: {rainfallIntensity} mm/h
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="range"
              min="0"
              max="100"
              value={rainfallIntensity}
              onChange={(e) => setRainfallIntensity(parseInt(e.target.value))}
              className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              disabled={isRunning}
            />
            <span className={`text-xs font-medium ${getIntensityColor(rainfallIntensity)}`}>
              {getIntensityLabel(rainfallIntensity)}
            </span>
          </div>
        </div>

        {/* Duration */}
        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Duration: {duration} hours
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="range"
              min="1"
              max="12"
              value={duration}
              onChange={(e) => setDuration(parseInt(e.target.value))}
              className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              disabled={isRunning}
            />
            <span className="text-xs text-gray-600 min-w-[2rem]">
              {duration}h
            </span>
          </div>
        </div>

        {/* Time Speed */}
        <div className="mb-3">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Simulation Speed: {timeSpeed}x
          </label>
          <div className="flex space-x-1">
            {[1, 5, 10, 20].map((speed) => (
              <button
                key={speed}
                onClick={() => handleSpeedChange(speed)}
                className={`flex-1 px-2 py-1 text-xs rounded ${
                  timeSpeed === speed
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
                disabled={isRunning}
              >
                {speed}x
              </button>
            ))}
          </div>
        </div>

        {/* Simulation Status */}
        {isRunning && (
          <div className="bg-white p-3 rounded-lg mb-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-gray-600">Current Time:</span>
                <span className="ml-1 font-medium">{formatTime(simulationStatus.currentTime || 0)}</span>
              </div>
              <div>
                <span className="text-gray-600">Duration:</span>
                <span className="ml-1 font-medium">{formatTime(simulationStatus.duration || 0)}</span>
              </div>
              <div>
                <span className="text-gray-600">Speed:</span>
                <span className="ml-1 font-medium">{simulationStatus.timeSpeed}x</span>
              </div>
              <div>
                <span className="text-gray-600">Progress:</span>
                <span className="ml-1 font-medium">{(simulationStatus.progress || 0).toFixed(1)}%</span>
              </div>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${simulationStatus.progress || 0}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Control Buttons */}
        <div className="flex space-x-2">
          {!isRunning ? (
            <button
              onClick={handleRunSimulation}
              className="flex-1 flex items-center justify-center px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors text-sm"
            >
              <Play className="w-4 h-4 mr-2" />
              Start
            </button>
          ) : (
            <>
              <button
                onClick={handleTogglePause}
                className="flex-1 flex items-center justify-center px-3 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-medium transition-colors text-sm"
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
                onClick={handleStopSimulation}
                className="flex-1 flex items-center justify-center px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors text-sm"
              >
                <Square className="w-4 h-4 mr-2" />
                Stop
              </button>
            </>
          )}
          
          <button
            onClick={handleStopSimulation}
            className="px-3 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors text-sm"
            disabled={!isRunning}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Simulation Info */}
      <div className="text-xs text-gray-600 bg-white p-2 rounded">
        <p className="mb-1">
          <strong>Simulation includes:</strong>
        </p>
        <ul className="list-disc list-inside space-y-0.5">
          <li>3 rainfall sensors with real-time data</li>
          <li>6 bio sensors with water level monitoring</li>
          <li>Animated risk indicators on the map</li>
          <li>Live alerts and notifications</li>
        </ul>
      </div>
    </div>
  );
};

export default SimulationControls;