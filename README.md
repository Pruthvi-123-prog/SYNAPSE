# Smart Urban Waterlogging Risk Monitor

A full-stack web application that simulates and visualizes urban waterlogging risk for sustainability and environmental safety.

## Features

- 🗺️ Interactive city map with colored street segments showing flood risk
- 🌧️ Rainfall simulation with adjustable intensity and duration
- ⏰ Time slider to animate flood propagation
- 📊 Top-5 high-risk segments dashboard
- 📱 Citizen reporting system with image upload
- 🔧 What-if scenarios for drain management
- 📈 Real-time risk prioritization

## Tech Stack

- **Frontend**: React + Tailwind CSS + Leaflet
- **Backend**: Node.js + Express + Prisma + SQLite
- **Simulation**: Custom hydrology engine
- **Maps**: Leaflet with OpenStreetMap

## Quick Start

### Option 1: Automated Setup (Recommended)
```bash
# Clone or download the project
# Navigate to the project directory
cd smart-urban-waterlogging-monitor

# Run the automated setup script
node setup.js
```

### Option 2: Manual Setup
1. **Install dependencies**:
   ```bash
   npm run install-all
   ```

2. **Setup database**:
   ```bash
   cd backend
   npx prisma generate
   npx prisma db push
   node seed.js
   cd ..
   ```

3. **Start the application**:
   ```bash
   npm run dev
   ```

4. **Open your browser**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## Project Structure

```
├── frontend/          # React application
├── backend/           # Node.js API server
├── data/             # Mock city data (roads, drains)
└── README.md         # This file
```

## API Endpoints

- `GET /api/simulation/run` - Run flood simulation
- `POST /api/reports` - Submit citizen report
- `GET /api/reports` - Get all reports
- `POST /api/upload` - Upload image for depth estimation
- `GET /api/segments` - Get road segments data
- `GET /api/drains` - Get drain nodes data

## Simulation Parameters

- **Rainfall Intensity**: 0-100 mm/h
- **Duration**: 1-24 hours
- **Imperviousness**: 0-100% (surface runoff factor)
- **Drain Capacity**: Variable per drain node

## Development

### Backend Development
```bash
cd backend
npm run dev
```

### Frontend Development
```bash
cd frontend
npm start
```

### Database Management
```bash
cd backend
npx prisma studio  # Open database GUI
npx prisma db push # Push schema changes
```

## Demo Features

### 🗺️ Interactive Map
- Real-time flood risk visualization with color-coded road segments
- Click on segments to view detailed information
- Drain status indicators (blocked/clear)
- Risk level legend and controls

### 🌧️ Simulation Engine
- Adjustable rainfall intensity (0-100 mm/h)
- Configurable duration (1-24 hours)
- Real-time flood propagation animation
- Hydrological calculations based on:
  - Surface imperviousness
  - Road slope and width
  - Drain capacity constraints

### 📊 Risk Dashboard
- Top 5 high-risk segments with priority scoring
- Drain status monitoring
- System statistics and risk distribution
- Real-time updates during simulation

### 📱 Citizen Reporting
- Image upload with AI depth estimation
- Location-based reporting
- Multiple report types (citizen, sensor, manual)
- Real-time data integration

### 🔧 What-If Scenarios
- Toggle drain blockages
- Compare before/after scenarios
- Impact assessment on flood risk

## Technical Implementation

### Hydrology Model
The simulation uses a simplified but effective hydrology model:
- **Runoff Calculation**: `runoff = rainfall × imperviousness × time_step`
- **Flow Capacity**: `capacity = width × slope_factor × 0.1`
- **Water Depth**: `depth = excess_water / (width × 1) × 100`
- **Risk Levels**: Based on water depth thresholds

### Data Models
- **RoadSegment**: Geometry, slope, width, imperviousness, criticality
- **DrainNode**: Location, capacity, blockage status
- **SimulationRun**: Parameters and results
- **Report**: Citizen reports with location and depth estimates

## Troubleshooting

### Common Issues
1. **Port already in use**: Change ports in package.json scripts
2. **Database errors**: Run `cd backend && npx prisma db push`
3. **Missing dependencies**: Run `npm run install-all`
4. **Map not loading**: Check internet connection for OpenStreetMap tiles

### Development Tips
- Use `cd backend && npx prisma studio` to inspect the database
- Check browser console for frontend errors
- Monitor backend logs for API issues
- Use the health check endpoint: `GET /api/health`

## Contributing

This is a hackathon project designed for rapid prototyping. Feel free to:
- Add more sophisticated hydrology models
- Implement real-time data feeds
- Add mobile responsiveness
- Integrate with real IoT sensors
- Add more visualization options

## License

MIT License - Feel free to use for hackathons and educational purposes!
