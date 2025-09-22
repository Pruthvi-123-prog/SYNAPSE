const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Read mock data
    const mockDataPath = path.join(__dirname, '../data/mock-city-data.json');
    const mockData = JSON.parse(fs.readFileSync(mockDataPath, 'utf8'));

    // Clear existing data
    await prisma.simulationResult.deleteMany();
    await prisma.simulationRun.deleteMany();
    await prisma.report.deleteMany();
    await prisma.roadSegment.deleteMany();
    await prisma.drainNode.deleteMany();

    console.log('🗑️  Cleared existing data');

    // Seed road segments
    console.log('🛣️  Seeding road segments...');
    for (const segment of mockData.roadSegments) {
      await prisma.roadSegment.create({
        data: {
          id: segment.id,
          name: segment.name,
          geometry: segment.geometry,
          slope: segment.slope,
          width: segment.width,
          imperviousness: segment.imperviousness,
          criticality: segment.criticality
        }
      });
    }

    // Seed drain nodes
    console.log('🚰 Seeding drain nodes...');
    for (const drain of mockData.drainNodes) {
      await prisma.drainNode.create({
        data: {
          id: drain.id,
          name: drain.name,
          location: drain.location,
          capacity: drain.capacity,
          isBlocked: drain.isBlocked
        }
      });
    }

    // Create some sample reports
    console.log('📝 Creating sample reports...');
    const sampleReports = [
      {
        roadSegmentId: 'segment-001',
        type: 'citizen',
        depthEstimate: 15.5,
        description: 'Water pooling at intersection',
        latitude: 40.7128,
        longitude: -74.0059
      },
      {
        roadSegmentId: 'segment-002',
        type: 'citizen',
        depthEstimate: 8.2,
        description: 'Minor flooding on Broadway',
        latitude: 40.7138,
        longitude: -74.0049
      },
      {
        roadSegmentId: 'segment-003',
        type: 'sensor',
        depthEstimate: 22.1,
        description: 'Sensor detected high water level',
        latitude: 40.7148,
        longitude: -74.0039
      }
    ];

    for (const report of sampleReports) {
      await prisma.report.create({
        data: report
      });
    }

    console.log('✅ Database seeding completed successfully!');
    console.log(`📊 Created ${mockData.roadSegments.length} road segments`);
    console.log(`🚰 Created ${mockData.drainNodes.length} drain nodes`);
    console.log(`📝 Created ${sampleReports.length} sample reports`);

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('🎉 Seeding process completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = seedDatabase;


