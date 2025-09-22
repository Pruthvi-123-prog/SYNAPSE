const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const { v4: uuidv4 } = require('uuid');
const sharp = require('sharp');
const WebSocket = require('ws');

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 5000;

// WebSocket server for real-time sensor data
const server = require('http').createServer(app);
const wss = new WebSocket.Server({ server });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('uploads'));

// Create uploads directory if it doesn't exist
if (!fs.existsSync('uploads')) {
  fs.mkdirSync('uploads');
}

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Simulation Engine
class SimulationEngine {
  constructor() {
    this.segments = [];
    this.drains = [];
  }

  async loadData() {
    this.segments = await prisma.roadSegment.findMany();
    this.drains = await prisma.drainNode.findMany();
  }

  // Simple hydrology simulation
  async runSimulation(rainfallIntensity, duration) {
    await this.loadData();
    
    const simulationRun = await prisma.simulationRun.create({
      data: {
        rainfallIntensity,
        duration,
        status: 'running'
      }
    });

    const results = [];
    const timeSteps = duration * 4; // 15-minute intervals
    
    for (let step = 0; step < timeSteps; step++) {
      const currentTime = step * 0.25; // hours
      const currentIntensity = this.getRainfallAtTime(rainfallIntensity, currentTime, duration);
      
      for (const segment of this.segments) {
        const waterDepth = this.calculateWaterDepth(segment, currentIntensity, step);
        const riskLevel = this.calculateRiskLevel(waterDepth);
        
        results.push({
          simulationRunId: simulationRun.id,
          roadSegmentId: segment.id,
          waterDepth,
          riskLevel,
          timestamp: new Date()
        });
      }
    }

    // Save results to database
    await prisma.simulationResult.createMany({
      data: results
    });

    // Update simulation status
    await prisma.simulationRun.update({
      where: { id: simulationRun.id },
      data: { status: 'completed' }
    });

    return simulationRun.id;
  }

  getRainfallAtTime(intensity, time, duration) {
    // Simple rainfall pattern - peak in middle, tapering off
    const normalizedTime = time / duration;
    if (normalizedTime < 0.1) return intensity * (normalizedTime / 0.1);
    if (normalizedTime > 0.9) return intensity * ((1 - normalizedTime) / 0.1);
    return intensity;
  }

  calculateWaterDepth(segment, rainfallIntensity, timeStep) {
    // Simple runoff calculation
    const runoff = (rainfallIntensity / 1000) * (segment.imperviousness / 100) * 0.25; // m³ per 15min
    
    // Flow accumulation based on slope and width
    const flowCapacity = segment.width * 0.1 * Math.max(0.01, segment.slope / 100); // m³ per 15min
    
    // Water depth calculation
    const excessWater = Math.max(0, runoff - flowCapacity);
    const waterDepth = (excessWater / (segment.width * 1)) * 100; // cm
    
    // Add some randomness for simulation
    const randomFactor = 0.8 + Math.random() * 0.4;
    return Math.max(0, waterDepth * randomFactor);
  }

  calculateRiskLevel(waterDepth) {
    if (waterDepth < 5) return 'low';
    if (waterDepth < 15) return 'medium';
    if (waterDepth < 30) return 'high';
    return 'critical';
  }

  async getTopRiskySegments(limit = 5) {
    const results = await prisma.simulationResult.findMany({
      where: {
        simulationRun: {
          status: 'completed'
        }
      },
      include: {
        roadSegment: true
      },
      orderBy: {
        waterDepth: 'desc'
      },
      take: limit
    });

    return results.map(result => ({
      id: result.roadSegment.id,
      name: result.roadSegment.name,
      waterDepth: result.waterDepth,
      riskLevel: result.riskLevel,
      criticality: result.roadSegment.criticality,
      priority: result.waterDepth * result.roadSegment.criticality
    }));
  }
}

const simulationEngine = new SimulationEngine();

// Sensor Simulation System
class SensorSimulator {
  constructor() {
    // Use exact coordinates requested
    this.rainfallSensors = [
      { id: 'rain-001', name: 'Rain Station A', lat: 12.884590, lng: 74.862368, intensity: 0 },
      { id: 'rain-002', name: 'Rain Station B', lat: 12.885040, lng: 74.864256, intensity: 0 },
      { id: 'rain-003', name: 'Rain Station C', lat: 12.882979704677421, lng: 74.86380544225578, intensity: 0 }
    ];

    this.drainageSensors = [
      { id: 'drain-001', name: 'Drain 1', lat: 12.884260, lng: 74.863727, waterLevel: 10.5, flowSpeed: 1.5, pressure: 100 },
      { id: 'drain-002', name: 'Drain 2', lat: 12.884768, lng: 74.863402, waterLevel: 10.5, flowSpeed: 1.5, pressure: 100 },
      { id: 'drain-003', name: 'Drain 3', lat: 12.885420, lng: 74.862971, waterLevel: 10.5, flowSpeed: 1.5, pressure: 100 },
      { id: 'drain-004', name: 'Drain 4', lat: 12.883750, lng: 74.864062, waterLevel: 10.5, flowSpeed: 1.5, pressure: 100 },
      { id: 'drain-005', name: 'Drain 5', lat: 12.882862, lng: 74.864419, waterLevel: 10.5, flowSpeed: 1.5, pressure: 100 },
      { id: 'drain-006', name: 'Drain 6', lat: 12.881798, lng: 74.864320, waterLevel: 10.5, flowSpeed: 1.5, pressure: 100 }
    ];

    // Map each drainage sensor to nearest rainfall sensor
    const nearestRain = (d) => {
      let best = this.rainfallSensors[0];
      let bestDist = Infinity;
      this.rainfallSensors.forEach(r => {
        const dx = (d.lat - r.lat);
        const dy = (d.lng - r.lng);
        const dist = dx*dx + dy*dy;
        if (dist < bestDist) { bestDist = dist; best = r; }
      });
      return best.id;
    };
    this.drainageSensors = this.drainageSensors.map(d => ({ ...d, nearbyRainSensor: nearestRain(d) }));

    this.currentRainfallIntensity = 0;
    this.isSimulationRunning = false;
    this.simulationInterval = null;
    this.clients = new Set();
    this.simulationTime = 0; // Current simulation time in minutes
    this.simulationDuration = 0; // Total simulation duration in minutes
    this.timeSpeed = 1; // Simulation speed multiplier (1x, 5x, 10x, 20x)
    this.isPaused = false;
    // Optimizer state
    this.appliedActions = new Set();
    this.interventions = this.generateInterventions();
  }

  // Start sensor simulation
  startSimulation(rainfallIntensity, duration = 720, timeSpeed = 1) {
    this.currentRainfallIntensity = rainfallIntensity;
    this.simulationDuration = duration; // Duration in minutes
    this.timeSpeed = timeSpeed;
    this.simulationTime = 0;
    this.isSimulationRunning = true;
    this.isPaused = false;

    // Clear existing interval
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
    }

    // Calculate update interval so that total simulation time shrinks with speed.
    // We target total real-time T = BASE_SECONDS / speed. Each tick advances 1 simulated minute.
    const BASE_SECONDS = 20; // 1x completes in 20s, 20x completes in 1s
    const totalRealMs = (BASE_SECONDS * 1000) / Math.max(1, this.timeSpeed);
    const updateInterval = Math.max(16, totalRealMs / Math.max(1, this.simulationDuration));

    this.simulationInterval = setInterval(() => {
      if (!this.isPaused) {
        this.updateSensors();
        this.simulationTime += 1;
        
        // Check if simulation is complete
        if (this.simulationTime >= this.simulationDuration) {
          this.stopSimulation();
        }
      }
      this.broadcastSensorData();
    }, updateInterval);
  }

  // Pause/resume simulation
  togglePause() {
    this.isPaused = !this.isPaused;
  }

  // Set simulation speed
  setTimeSpeed(speed) {
    this.timeSpeed = speed;
    if (this.isSimulationRunning) {
      // Restart with new speed
      const currentIntensity = this.currentRainfallIntensity;
      const remainingTime = this.simulationDuration - this.simulationTime;
      this.startSimulation(currentIntensity, remainingTime, speed);
    }
  }

  // Reset simulation
  resetSimulation() {
    this.stopSimulation();
    this.simulationTime = 0;
    this.currentRainfallIntensity = 0;
    
    // Reset all sensors to baseline
    this.rainfallSensors.forEach(sensor => {
      sensor.intensity = 0;
    });
    
    this.drainageSensors.forEach(sensor => {
      sensor.waterLevel = 10.5;
      sensor.flowSpeed = 1.5;
      sensor.pressure = 100;
    });
  }

  // Stop sensor simulation
  stopSimulation() {
    this.isSimulationRunning = false;
    if (this.simulationInterval) {
      clearInterval(this.simulationInterval);
      this.simulationInterval = null;
    }
  }

  // Update all sensor readings
  updateSensors() {
    // Update rainfall sensors with time-based intensity
    this.rainfallSensors.forEach(sensor => {
      // Calculate time-based rainfall intensity (peaks in middle, tapers off)
      const timeProgress = this.simulationTime / this.simulationDuration;
      let timeMultiplier = 1;
      
      if (timeProgress < 0.1) {
        timeMultiplier = timeProgress / 0.1; // Ramp up
      } else if (timeProgress > 0.8) {
        timeMultiplier = (1 - timeProgress) / 0.2; // Ramp down
      }
      
      // Add some randomness to rainfall intensity
      const variation = (Math.random() - 0.5) * 0.2; // ±10% variation
      sensor.intensity = Math.max(0, this.currentRainfallIntensity * timeMultiplier * (1 + variation));
    });

    // Update drainage sensors based on nearby rainfall
    this.drainageSensors.forEach(sensor => {
      // Find nearby rainfall sensor
      const nearbyRainSensor = this.rainfallSensors.find(rs => rs.id === sensor.nearbyRainSensor);
      let localRainfall = nearbyRainSensor ? nearbyRainSensor.intensity : 0;

      // If a close_street intervention near this rain sensor is applied, reduce effective rainfall
      if (this.isActionApplied(`close_street:${sensor.nearbyRainSensor}`)) {
        localRainfall = Math.max(0, localRainfall * 0.85);
      }
      
      // Water level calculation based on local rainfall
      const waterLevelIncrease = localRainfall / 20; // Convert mm/h to ft
      
      // Water level rises with rainfall, decreases slowly after
      if (localRainfall > 0) {
        sensor.waterLevel += waterLevelIncrease;
      } else {
        sensor.waterLevel = Math.max(9.5, sensor.waterLevel - 0.05); // Slow decrease
      }

      // Apply clear_drain effect: reduce water level and improve flow
      if (this.isActionApplied(`clear_drain:${sensor.id}`)) {
        sensor.waterLevel = Math.max(9.2, sensor.waterLevel - 0.8);
        sensor.flowSpeed = Math.max(sensor.flowSpeed, 1.3 + Math.random() * 0.5);
      }

      // Apply open_valve effect: relieve upstream pressure and slightly reduce level
      if (this.isActionApplied(`open_valve:${sensor.id}`)) {
        sensor.waterLevel = Math.max(9.3, sensor.waterLevel - 0.5);
      }

      // Flow speed calculation
      if (sensor.waterLevel > 13.0) {
        // Overflow condition - flow speed drops significantly
        sensor.flowSpeed = 0.1 + Math.random() * 0.2; // 0.1-0.3 m/s
      } else if (sensor.waterLevel > 11.0) {
        // High water level - reduced flow
        sensor.flowSpeed = 0.5 + Math.random() * 0.3; // 0.5-0.8 m/s
      } else if (sensor.waterLevel > 9.5) {
        // Normal conditions
        sensor.flowSpeed = 1.0 + Math.random() * 0.5; // 1.0-1.5 m/s
      } else {
        // Low water level - optimal flow
        sensor.flowSpeed = 1.5 + Math.random() * 0.3; // 1.5-1.8 m/s
      }

      // Pressure calculation
      const basePressure = 100;
      const waterLevelPressure = Math.max(0, (sensor.waterLevel - 10) * 15);
      const flowPressure = sensor.flowSpeed < 0.5 ? 80 : 0; // High pressure if blocked
      const rainfallPressure = localRainfall > 30 ? 20 : 0; // Extra pressure during heavy rain
      let pressure = basePressure + waterLevelPressure + flowPressure + rainfallPressure + (Math.random() - 0.5) * 5;
      // Valves relieve pressure more
      if (this.isActionApplied(`open_valve:${sensor.id}`)) {
        pressure -= 20;
      }
      sensor.pressure = Math.max(50, pressure);
    });
  }

  // ---------- Optimizer helpers ----------
  generateInterventions() {
    // Create default interventions near each drainage sensor and rain sensor
    const actions = [];
    this.drainageSensors.forEach(ds => {
      actions.push({
        id: `clear_drain:${ds.id}`,
        type: 'clear_drain',
        label: `Clear Drain at ${ds.name}`,
        location: { lat: ds.lat, lng: ds.lng },
        cost: 2
      });
      actions.push({
        id: `open_valve:${ds.id}`,
        type: 'open_valve',
        label: `Open Valve near ${ds.name}`,
        location: { lat: ds.lat, lng: ds.lng },
        cost: 1
      });
    });
    this.rainfallSensors.forEach(rs => {
      actions.push({
        id: `close_street:${rs.id}`,
        type: 'close_street',
        label: `Temporarily Close Street near ${rs.name}`,
        location: { lat: rs.lat, lng: rs.lng },
        cost: 1
      });
    });
    return actions;
  }

  isActionApplied(actionId) {
    return this.appliedActions.has(actionId);
  }

  listInterventions() {
    return this.interventions;
  }

  computeExposure() {
    // Simple exposure metric: sum of max(0, waterLevel-9.5)^2 to emphasize higher levels
    return this.drainageSensors.reduce((sum, s) => {
      const over = Math.max(0, s.waterLevel - 9.5);
      return sum + over * over;
    }, 0);
  }

  // Estimate benefit for a single action by simulating its local effect once
  estimateActionBenefit(actionId) {
    const [type, targetId] = actionId.split(':');
    // Snapshot current metrics
    const before = this.computeExposure();
    // Apply temporary effect
    const appliedBefore = this.appliedActions.has(actionId);
    this.appliedActions.add(actionId);
    // Recompute derived metrics once by calling updateSensors with zero time advance effects
    // We'll approximate by applying deterministic deductions without advancing time
    // Create a shallow adjustment to target sensor for evaluation
    let delta = 0;
    const targetDrain = this.drainageSensors.find(d => d.id === targetId);
    const targetRain = this.rainfallSensors.find(r => r.id === targetId);
    if (type === 'clear_drain' && targetDrain) {
      const prev = targetDrain.waterLevel;
      targetDrain.waterLevel = Math.max(9.2, targetDrain.waterLevel - 0.8);
      delta = prev - targetDrain.waterLevel;
    } else if (type === 'open_valve' && targetDrain) {
      const prev = targetDrain.waterLevel;
      targetDrain.waterLevel = Math.max(9.3, targetDrain.waterLevel - 0.5);
      delta = prev - targetDrain.waterLevel;
    } else if (type === 'close_street' && targetRain) {
      // Reduce nearby drainage sensors impact slightly
      this.drainageSensors
        .filter(d => d.nearbyRainSensor === targetRain.id)
        .forEach(d => {
          d.waterLevel = Math.max(9.4, d.waterLevel - 0.3);
        });
    }
    const after = this.computeExposure();
    // revert temporary if it was not applied before
    if (!appliedBefore) {
      this.appliedActions.delete(actionId);
    }
    // Note: We didn't store exact previous per sensor; approximation is OK for greedy ranking
    return Math.max(0, before - after);
  }

  greedyOptimize(budget) {
    // Recompute interventions (in case of new sensors)
    this.interventions = this.generateInterventions();
    const selected = [];
    let remaining = budget;
    // Simple loop: pick best benefit/cost each step
    // Limit iterations for speed
    const maxIters = Math.min(10, this.interventions.length);
    for (let i = 0; i < maxIters && remaining > 0; i++) {
      let best = null;
      for (const action of this.interventions) {
        if (selected.find(s => s.id === action.id)) continue;
        if (action.cost > remaining) continue;
        const benefit = this.estimateActionBenefit(action.id);
        const score = benefit / action.cost;
        if (!best || score > best.score) {
          best = { ...action, benefit, score };
        }
      }
      if (!best) break;
      selected.push(best);
      remaining -= best.cost;
      // keep applied to accumulate effects
      this.appliedActions.add(best.id);
    }
    const before = this.computeExposure();
    const after = before - selected.reduce((s, a) => s + a.benefit, 0);
    return { selected, before, after };
  }

  applyActions(actionIds = []) {
    actionIds.forEach(id => this.appliedActions.add(id));
  }

  resetActions() {
    this.appliedActions.clear();
  }

  // Get current sensor data
  getRainfallSensors() {
    return this.rainfallSensors.map(sensor => ({
      ...sensor,
      status: this.getSensorStatus(sensor.intensity, 'rainfall'),
      timestamp: new Date().toISOString(),
      simulationTime: this.simulationTime,
      simulationProgress: this.simulationDuration > 0 ? (this.simulationTime / this.simulationDuration) * 100 : 0
    }));
  }

  getDrainageSensors() {
    return this.drainageSensors.map(sensor => ({
      ...sensor,
      status: this.getSensorStatus(sensor.waterLevel, 'drainage'),
      timestamp: new Date().toISOString(),
      simulationTime: this.simulationTime,
      simulationProgress: this.simulationDuration > 0 ? (this.simulationTime / this.simulationDuration) * 100 : 0
    }));
  }

  // Get simulation status
  getSimulationStatus() {
    return {
      isRunning: this.isSimulationRunning,
      isPaused: this.isPaused,
      currentTime: this.simulationTime,
      duration: this.simulationDuration,
      progress: this.simulationDuration > 0 ? (this.simulationTime / this.simulationDuration) * 100 : 0,
      timeSpeed: this.timeSpeed,
      rainfallIntensity: this.currentRainfallIntensity
    };
  }

  // Determine sensor status based on thresholds
  getSensorStatus(value, type) {
    if (type === 'rainfall') {
      if (value > 50) return 'critical';
      if (value > 25) return 'warning';
      return 'normal';
    } else if (type === 'drainage') {
      if (value > 13.0) return 'critical';
      if (value > 11.0) return 'warning';
      return 'normal';
    }
    return 'normal';
  }

  // Broadcast sensor data to all connected clients
  broadcastSensorData() {
    const data = {
      type: 'sensor_update',
      rainfall: this.getRainfallSensors(),
      drainage: this.getDrainageSensors(),
      timestamp: new Date().toISOString()
    };

    this.clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify(data));
      }
    });
  }

  // Add WebSocket client
  addClient(client) {
    this.clients.add(client);
    
    // Send initial data
    const initialData = {
      type: 'sensor_data',
      rainfall: this.getRainfallSensors(),
      drainage: this.getDrainageSensors(),
      timestamp: new Date().toISOString()
    };
    client.send(JSON.stringify(initialData));
  }

  // Remove WebSocket client
  removeClient(client) {
    this.clients.delete(client);
  }
}

const sensorSimulator = new SensorSimulator();

// WebSocket connection handling
wss.on('connection', (ws) => {
  console.log('📡 New sensor data client connected');
  sensorSimulator.addClient(ws);

  ws.on('close', () => {
    console.log('📡 Sensor data client disconnected');
    sensorSimulator.removeClient(ws);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
    sensorSimulator.removeClient(ws);
  });
});

// Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Get road segments
app.get('/api/segments', async (req, res) => {
  try {
    const segments = await prisma.roadSegment.findMany();
    res.json(segments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get drain nodes
app.get('/api/drains', async (req, res) => {
  try {
    const drains = await prisma.drainNode.findMany();
    res.json(drains);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Run simulation
app.post('/api/simulation/run', async (req, res) => {
  try {
    const { rainfallIntensity, duration, timeSpeed = 1 } = req.body;
    
    if (!rainfallIntensity || !duration) {
      return res.status(400).json({ error: 'rainfallIntensity and duration are required' });
    }

    // Start sensor simulation
    sensorSimulator.startSimulation(rainfallIntensity, duration, timeSpeed);

    const simulationId = await simulationEngine.runSimulation(rainfallIntensity, duration);
    res.json({ simulationId, message: 'Simulation started' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Pause/Resume simulation
app.post('/api/simulation/toggle-pause', (req, res) => {
  try {
    sensorSimulator.togglePause();
    res.json({ message: 'Simulation toggled', isPaused: sensorSimulator.isPaused });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Set simulation speed
app.post('/api/simulation/speed', (req, res) => {
  try {
    const { speed } = req.body;
    if (!speed || ![1, 5, 10, 20].includes(speed)) {
      return res.status(400).json({ error: 'Speed must be 1, 5, 10, or 20' });
    }
    sensorSimulator.setTimeSpeed(speed);
    res.json({ message: 'Speed updated', speed });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Reset simulation
app.post('/api/simulation/reset', (req, res) => {
  try {
    sensorSimulator.resetSimulation();
    sensorSimulator.resetActions();
    res.json({ message: 'Simulation reset' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get simulation status
app.get('/api/simulation/status', (req, res) => {
  try {
    const status = sensorSimulator.getSimulationStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ---------- Optimizer Endpoints ----------
// List interventions
app.get('/api/optimizer/interventions', (req, res) => {
  try {
    const list = sensorSimulator.listInterventions();
    res.json(list);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Run greedy optimizer with budget
app.post('/api/optimizer/run', (req, res) => {
  try {
    const { budget = 4 } = req.body;
    const result = sensorSimulator.greedyOptimize(budget);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Apply selected actions
app.post('/api/optimizer/apply', (req, res) => {
  try {
    const { actions = [] } = req.body; // array of action ids
    sensorSimulator.applyActions(actions);
    res.json({ message: 'Actions applied', actionsApplied: actions });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get rainfall sensors data
app.get('/api/rainfall-sensors', (req, res) => {
  try {
    const sensors = sensorSimulator.getRainfallSensors();
    res.json(sensors);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get drainage sensors data
app.get('/api/drainage-sensors', (req, res) => {
  try {
    const sensors = sensorSimulator.getDrainageSensors();
    res.json(sensors);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all sensor data
app.get('/api/sensors', (req, res) => {
  try {
    const data = {
      rainfall: sensorSimulator.getRainfallSensors(),
      drainage: sensorSimulator.getDrainageSensors(),
      timestamp: new Date().toISOString()
    };
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Live formatted sensor data for charts/dashboard
app.get('/api/sensors/live', (req, res) => {
  try {
    const rainfall = sensorSimulator.getRainfallSensors().map(r => ({
      id: r.id,
      name: r.name,
      location: [r.lat, r.lng],
      rainfall_mmhr: r.intensity,
      status: r.status,
      timestamp: r.timestamp
    }));
    const drainage = sensorSimulator.getDrainageSensors().map(d => ({
      id: d.id,
      name: d.name,
      location: [d.lat, d.lng],
      water_level_ft: d.waterLevel,
      flow_speed_ms: d.flowSpeed,
      pressure_kpa: d.pressure,
      status: d.status,
      timestamp: d.timestamp
    }));
    res.json({ rainfall, drainage });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Stop sensor simulation
app.post('/api/simulation/stop', (req, res) => {
  try {
    sensorSimulator.stopSimulation();
    res.json({ message: 'Sensor simulation stopped' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get simulation results
app.get('/api/simulation/results/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const results = await prisma.simulationResult.findMany({
      where: { simulationRunId: id },
      include: { roadSegment: true }
    });
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get top risky segments
app.get('/api/simulation/top-risky', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;
    const topRisky = await simulationEngine.getTopRiskySegments(limit);
    res.json(topRisky);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Submit citizen report
app.post('/api/reports', async (req, res) => {
  try {
    const { roadSegmentId, type, depthEstimate, description, latitude, longitude } = req.body;
    
    const report = await prisma.report.create({
      data: {
        roadSegmentId,
        type: type || 'citizen',
        depthEstimate,
        description,
        latitude,
        longitude
      }
    });
    
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all reports
app.get('/api/reports', async (req, res) => {
  try {
    const reports = await prisma.report.findMany({
      include: { roadSegment: true },
      orderBy: { timestamp: 'desc' }
    });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Upload image and estimate depth
app.post('/api/upload', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    // Mock depth estimation (random between 5-30 cm)
    const depthEstimate = 5 + Math.random() * 25;
    
    // Process image with Sharp (resize, optimize)
    const processedImage = await sharp(req.file.path)
      .resize(800, 600, { fit: 'inside' })
      .jpeg({ quality: 80 })
      .toBuffer();
    
    // Save processed image
    const processedPath = `uploads/processed-${req.file.filename}`;
    fs.writeFileSync(processedPath, processedImage);
    
    res.json({
      imageUrl: `/uploads/processed-${req.file.filename}`,
      depthEstimate: Math.round(depthEstimate * 10) / 10,
      message: 'Image processed successfully'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle drain status
app.patch('/api/drains/:id/toggle', async (req, res) => {
  try {
    const { id } = req.params;
    const drain = await prisma.drainNode.findUnique({ where: { id } });
    
    if (!drain) {
      return res.status(404).json({ error: 'Drain not found' });
    }

    const updatedDrain = await prisma.drainNode.update({
      where: { id },
      data: { isBlocked: !drain.isBlocked }
    });

    res.json(updatedDrain);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 5MB.' });
    }
  }
  res.status(500).json({ error: error.message });
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Backend server running on port ${PORT}`);
  console.log(`📊 API available at http://localhost:${PORT}/api`);
  console.log(`📡 WebSocket server available at ws://localhost:${PORT}`);
});

module.exports = app;
