require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Hub = require('./models/Hub');
const Customer = require('./models/Customer');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  const hubsData = [
    { name: 'Ahmedabad Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
    { name: 'Vadodara Express Hub', city: 'Vadodara', pincode: '390001', isOperational: true },
    { name: 'Surat South Hub', city: 'Surat', pincode: '395001', isOperational: true },
    { name: 'Rajkot Maintenance Hub', city: 'Rajkot', pincode: '360001', isOperational: false },
  ];

  for (const hub of hubsData) {
    await Hub.findOneAndUpdate(
      { name: hub.name },
      { $set: hub },
      { upsert: true, new: true, runValidators: true }
    );
  }
  console.log(`Seeded ${hubsData.length} hubs (including 1 non-operational hub)`);

  const customerPass = await bcrypt.hash('Customer@123', 10);
  await Customer.findOneAndUpdate(
    { email: 'aarav@swiftparcel.in' },
    {
      $setOnInsert: {
        name: 'Aarav Patel',
        email: 'aarav@swiftparcel.in',
        password: customerPass,
        phone: '9876543210',
        role: 'customer',
      },
    },
    { upsert: true, new: true }
  );

  const agentPass = await bcrypt.hash('Agent@123', 10);
  await Customer.findOneAndUpdate(
    { email: 'agent@swiftparcel.in' },
    {
      $set: {
        name: 'Riya Shah (Agent)',
        email: 'agent@swiftparcel.in',
        password: agentPass,
        phone: '9876500001',
        role: 'agent',
      },
    },
    { upsert: true, new: true }
  );
  console.log('Seeded demo customer (aarav@swiftparcel.in) and agent (agent@swiftparcel.in)');

  await mongoose.disconnect();
  console.log('Seed complete.');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
