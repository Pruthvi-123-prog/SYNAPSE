import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

// Request interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// API endpoints
export const getSegments = () => api.get('/segments').then(res => res.data);
export const getDrains = () => api.get('/drains').then(res => res.data);
export const getTopRiskySegments = (limit = 5) => 
  api.get(`/simulation/top-risky?limit=${limit}`).then(res => res.data);

export const runSimulation = (rainfallIntensity, duration) =>
  api.post('/simulation/run', { rainfallIntensity, duration }).then(res => res.data);

export const getSimulationResults = (simulationId) =>
  api.get(`/simulation/results/${simulationId}`).then(res => res.data);

export const submitReport = (reportData) =>
  api.post('/reports', reportData).then(res => res.data);

export const uploadImage = (file) => {
  const formData = new FormData();
  formData.append('image', file);
  return api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }).then(res => res.data);
};

export const toggleDrain = (drainId) =>
  api.patch(`/drains/${drainId}/toggle`).then(res => res.data);

export const getReports = () =>
  api.get('/reports').then(res => res.data);

// Sensor data endpoints
export const getRainfallSensors = () =>
  api.get('/rainfall-sensors').then(res => res.data);

export const getDrainageSensors = () =>
  api.get('/drainage-sensors').then(res => res.data);

export const getAllSensors = () =>
  api.get('/sensors').then(res => res.data);

export const stopSimulation = () =>
  api.post('/simulation/stop').then(res => res.data);

// Enhanced simulation control endpoints
export const togglePause = () =>
  api.post('/simulation/toggle-pause').then(res => res.data);

export const setSimulationSpeed = (speed) =>
  api.post('/simulation/speed', { speed }).then(res => res.data);

export const resetSimulation = () =>
  api.post('/simulation/reset').then(res => res.data);

export const getSimulationStatus = () =>
  api.get('/simulation/status').then(res => res.data);

export default api;
