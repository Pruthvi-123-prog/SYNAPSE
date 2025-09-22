import React, { useState } from 'react';
import { AlertTriangle, Droplets, MapPin, Clock, TrendingUp, Activity } from 'lucide-react';
import AnalyticsDashboard from './AnalyticsDashboard';

const Sidebar = ({ topRisky, segments, drains, onSegmentClick, rainfallSensors = [], drainageSensors = [] }) => {
  const [activeTab, setActiveTab] = useState('risky');

  const getRiskIcon = (riskLevel) => {
    switch (riskLevel) {
      case 'critical':
        return <AlertTriangle className="w-4 h-4 text-red-800" />;
      case 'high':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'medium':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default:
        return <Droplets className="w-4 h-4 text-green-500" />;
    }
  };

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'critical':
        return 'bg-red-50 border-red-200 text-red-800';
      case 'high':
        return 'bg-red-50 border-red-200 text-red-600';
      case 'medium':
        return 'bg-yellow-50 border-yellow-200 text-yellow-600';
      default:
        return 'bg-green-50 border-green-200 text-green-600';
    }
  };

  const formatPriority = (priority) => {
    return Math.round(priority * 100) / 100;
  };

  const blockedDrains = drains.filter(drain => drain.isBlocked);
  const clearDrains = drains.filter(drain => !drain.isBlocked);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Tab Navigation */}
      <div className="flex border-b">
        <button
          onClick={() => setActiveTab('risky')}
          className={`flex-1 px-3 py-2 text-sm font-medium ${
            activeTab === 'risky'
              ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Risks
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
          onClick={() => setActiveTab('drains')}
          className={`flex-1 px-3 py-2 text-sm font-medium ${
            activeTab === 'drains'
              ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Drains
        </button>
        <button
          onClick={() => setActiveTab('stats')}
          className={`flex-1 px-3 py-2 text-sm font-medium ${
            activeTab === 'stats'
              ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Stats
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'sensors' && (
          <AnalyticsDashboard 
            rainfallSensors={rainfallSensors}
            drainageSensors={drainageSensors}
          />
        )}

        {activeTab === 'risky' && (
          <div className="p-4">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
              <TrendingUp className="w-4 h-4 mr-2" />
              High Risk Segments
            </h3>
            
            {topRisky.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Droplets className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No simulation data available</p>
                <p className="text-sm">Run a simulation to see risk levels</p>
              </div>
            ) : (
              <div className="space-y-3">
                {topRisky.map((segment, index) => (
                  <div
                    key={segment.id}
                    className={`p-3 rounded-lg border cursor-pointer hover:shadow-md transition-shadow ${getRiskColor(segment.riskLevel)}`}
                    onClick={() => onSegmentClick(segment)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-1">
                          {getRiskIcon(segment.riskLevel)}
                          <span className="font-medium text-sm">
                            #{index + 1} {segment.name}
                          </span>
                        </div>
                        <div className="text-xs space-y-1">
                          <div className="flex justify-between">
                            <span>Water Depth:</span>
                            <span className="font-medium">{segment.waterDepth?.toFixed(1)} cm</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Priority:</span>
                            <span className="font-medium">{formatPriority(segment.priority)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Criticality:</span>
                            <span className="font-medium">{(segment.criticality * 100).toFixed(0)}%</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'drains' && (
          <div className="p-4">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
              <MapPin className="w-4 h-4 mr-2" />
              Drain Status
            </h3>
            
            <div className="space-y-3">
              {/* Blocked Drains */}
              {blockedDrains.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-red-600 mb-2">
                    Blocked Drains ({blockedDrains.length})
                  </h4>
                  <div className="space-y-2">
                    {blockedDrains.map((drain) => (
                      <div
                        key={drain.id}
                        className="p-2 bg-red-50 border border-red-200 rounded text-sm"
                      >
                        <div className="font-medium text-red-800">{drain.name}</div>
                        <div className="text-red-600 text-xs">
                          Capacity: {drain.capacity} L/s
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Clear Drains */}
              <div>
                <h4 className="text-sm font-medium text-green-600 mb-2">
                  Clear Drains ({clearDrains.length})
                </h4>
                <div className="space-y-2">
                  {clearDrains.map((drain) => (
                    <div
                      key={drain.id}
                      className="p-2 bg-green-50 border border-green-200 rounded text-sm"
                    >
                      <div className="font-medium text-green-800">{drain.name}</div>
                      <div className="text-green-600 text-xs">
                        Capacity: {drain.capacity} L/s
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'stats' && (
          <div className="p-4">
            <h3 className="font-semibold text-gray-800 mb-3 flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              System Statistics
            </h3>
            
            <div className="space-y-4">
              <div className="bg-gray-50 p-3 rounded-lg">
                <h4 className="font-medium text-gray-800 mb-2">Infrastructure</h4>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Road Segments:</span>
                    <span className="font-medium">{segments.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Drain Nodes:</span>
                    <span className="font-medium">{drains.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Blocked Drains:</span>
                    <span className="font-medium text-red-600">{blockedDrains.length}</span>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 p-3 rounded-lg">
                <h4 className="font-medium text-gray-800 mb-2">Risk Distribution</h4>
                {topRisky.length > 0 ? (
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between">
                      <span>Critical:</span>
                      <span className="font-medium text-red-800">
                        {topRisky.filter(s => s.riskLevel === 'critical').length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>High:</span>
                      <span className="font-medium text-red-500">
                        {topRisky.filter(s => s.riskLevel === 'high').length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Medium:</span>
                      <span className="font-medium text-yellow-500">
                        {topRisky.filter(s => s.riskLevel === 'medium').length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Low:</span>
                      <span className="font-medium text-green-500">
                        {topRisky.filter(s => s.riskLevel === 'low').length}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No simulation data</p>
                )}
              </div>

              <div className="bg-blue-50 p-3 rounded-lg">
                <h4 className="font-medium text-blue-800 mb-2">Quick Actions</h4>
                <div className="space-y-2 text-sm">
                  <button className="w-full text-left text-blue-600 hover:text-blue-800">
                    • View all reports
                  </button>
                  <button className="w-full text-left text-blue-600 hover:text-blue-800">
                    • Export risk data
                  </button>
                  <button className="w-full text-left text-blue-600 hover:text-blue-800">
                    • Generate report
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
