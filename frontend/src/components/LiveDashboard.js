import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';

const LiveDashboard = ({ running = false, isPaused = false, showKpis = true }) => {
  const [rainfall, setRainfall] = useState([]);
  const [drainage, setDrainage] = useState([]);
  const [history, setHistory] = useState([]); // array of { t, sensors }
  const timerRef = useRef(null);
  const [paused, setPaused] = useState(isPaused || !running);

  const fetchLive = async () => {
    try {
      const res = await fetch('/api/sensors/live');
      if (!res.ok) return;
      const data = await res.json();
      setRainfall(data.rainfall || []);
      setDrainage(data.drainage || []);
      const t = new Date().toLocaleTimeString();
      setHistory(prev => [...prev.slice(-60), {
        t,
        rainfall: data.rainfall,
        drainage: data.drainage
      }]);
    } catch {}
  };

  useEffect(() => {
    // follow external running/paused state
    setPaused(isPaused || !running);
  }, [running, isPaused]);

  useEffect(() => {
    fetchLive();
    if (timerRef.current) clearInterval(timerRef.current);
    if (!paused) {
      timerRef.current = setInterval(fetchLive, 2000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [paused]);

  // Build chart datasets
  const rainfallSeries = useMemo(() => {
    // Multiple lines: each sensor id -> values over time
    const ids = new Set();
    history.forEach(h => (h.rainfall || []).forEach(r => ids.add(r.id)));
    const rows = history.map(h => {
      const row = { t: h.t };
      (h.rainfall || []).forEach(r => { row[r.id] = r.rainfall_mmhr; });
      return row;
    });
    return { ids: Array.from(ids), rows };
  }, [history]);

  const drainageWL = useMemo(() => history.map(h => ({
    t: h.t,
    avg: (h.drainage || []).reduce((s, d) => s + (d.water_level_ft || 0), 0) / Math.max(1, (h.drainage || []).length)
  })), [history]);

  const drainageFlow = useMemo(() => history.map(h => ({
    t: h.t,
    avg: (h.drainage || []).reduce((s, d) => s + (d.flow_speed_ms || 0), 0) / Math.max(1, (h.drainage || []).length)
  })), [history]);

  const drainagePressure = useMemo(() => history.map(h => ({
    t: h.t,
    avg: (h.drainage || []).reduce((s, d) => s + (d.pressure_kpa || 0), 0) / Math.max(1, (h.drainage || []).length)
  })), [history]);

  const kpis = useMemo(() => {
    const avgRain = rainfall.reduce((s, r) => s + (r.rainfall_mmhr || 0), 0) / Math.max(1, rainfall.length);
    const aboveSafe = drainage.filter(d => (d.water_level_ft || 0) > 11).length;
    // Rough flooded area proxy using count above safe * factor
    const floodedArea = aboveSafe * 0.01; // sq km (mock)
    const popRisk = aboveSafe * 150; // mock persons
    return { avgRain, aboveSafe, floodedArea, popRisk };
  }, [rainfall, drainage]);

  const anyCritical = drainage.some(d => (d.water_level_ft || 0) > 13 || (d.pressure_kpa || 0) > 150);

  return (
    <div className="flex-1 flex flex-col overflow-y-auto">
      {showKpis && (
        <div className="grid grid-cols-2 gap-3 p-4">
          <div className={`p-3 rounded border ${anyCritical ? 'bg-red-50 border-red-200' : 'bg-white'}`}>
            <div className="text-gray-500 text-sm">Avg Rainfall</div>
            <div className="text-2xl font-bold">{kpis.avgRain.toFixed(1)} mm/h</div>
          </div>
          <div className={`p-3 rounded border ${kpis.aboveSafe > 0 ? 'bg-yellow-50 border-yellow-200' : 'bg-white'}`}>
            <div className="text-gray-500 text-sm">Drains > 11ft</div>
            <div className="text-2xl font-bold">{kpis.aboveSafe}</div>
          </div>
          <div className="p-3 rounded border bg-white">
            <div className="text-gray-500 text-sm">Flooded Area (est)</div>
            <div className="text-2xl font-bold">{kpis.floodedArea.toFixed(2)} km²</div>
          </div>
          <div className="p-3 rounded border bg-white">
            <div className="text-gray-500 text-sm">Population at Risk (est)</div>
            <div className="text-2xl font-bold">{kpis.popRisk}</div>
          </div>
          <div className="col-span-2 flex justify-end">
            <button
              className={`px-3 py-1 text-sm rounded ${paused ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700'}`}
              onClick={() => setPaused(p => !p)}
            >
              {paused ? 'Resume Live Updates' : 'Pause Live Updates'}
            </button>
          </div>
        </div>
      )}
      {/* Charts stacked vertically */}
      <div className="p-4 flex flex-col gap-4">
        {/* Rainfall Intensity */}
        <div className="bg-white rounded border p-3">
          <h4 className="font-semibold text-gray-800 mb-2">Rainfall Intensity vs Time</h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rainfallSeries.rows}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="t" minTickGap={20} />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                {rainfallSeries.ids.map((id, idx) => (
                  <Line key={id} type="monotone" dataKey={id} stroke={['#2563eb','#16a34a','#dc2626','#f59e0b','#7c3aed'][idx % 5]} dot={false} strokeWidth={2} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Water Level */}
        <div className="bg-white rounded border p-3">
          <h4 className="font-semibold text-gray-800 mb-2">Water Level vs Time</h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={drainageWL}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="t" minTickGap={20} />
                <YAxis domain={[8, 16]} />
                <Tooltip />
                <Area type="monotone" dataKey="avg" stroke="#2563eb" fill="#93c5fd" fillOpacity={0.4} />
                <Line type="monotone" dataKey={() => 9.5} stroke="#10B981" strokeDasharray="5 5" strokeWidth={2} />
                <Line type="monotone" dataKey={() => 13} stroke="#EF4444" strokeDasharray="5 5" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Flow Speed */}
        <div className="bg-white rounded border p-3">
          <h4 className="font-semibold text-gray-800 mb-2">Flow Speed vs Time</h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={drainageFlow}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="t" minTickGap={20} />
                <YAxis domain={[0, 2]} />
                <Tooltip />
                <Line type="monotone" dataKey="avg" stroke="#10B981" dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Pressure */}
        <div className="bg-white rounded border p-3">
          <h4 className="font-semibold text-gray-800 mb-2">Pressure vs Time</h4>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={drainagePressure}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="t" minTickGap={20} />
                <YAxis domain={[80, 200]} />
                <Tooltip />
                <Line type="monotone" dataKey="avg" stroke="#7c3aed" dot={false} strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveDashboard;



