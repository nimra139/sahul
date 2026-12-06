require('dotenv').config();
const dns = require('dns');
dns.setServers(['8.8.8.8', '1.1.1.1']);
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('./models/User');
const ProviderProfile = require('./models/ProviderProfile');
const fs = require('fs');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  const password = await bcrypt.hash('Sahulat@123', 10);

  const roles = [
    ['Areeba Memon', 'customer@sahulat.pk', 'Customer', 'North Nazimabad'],
    ['Mahnoor Javed', 'provider@sahulat.pk', 'Provider', 'PECHS'],
    ['Sahulat Admin', 'admin@sahulat.pk', 'Admin', 'Karachi'],
    ['DHA Admin', 'admin-dha@sahulat.pk', 'Admin', 'DHA'],
    ['Clifton Admin', 'admin-clifton@sahulat.pk', 'Admin', 'Clifton'],
    ['Dr. Sana Memon', 'doctor@sahulat.pk', 'Provider', 'Clifton'],
  ];

  for (const [name, email, role, area] of roles) {
    await User.findOneAndUpdate({ email }, { name, email, password, role, area, phone: '0300-0000000', walletBalance: 5000 }, { upsert: true, new: true, setDefaultsOnInsert: true });
  }

  const provider = await User.findOne({ email: 'provider@sahulat.pk' });
  await ProviderProfile.findOneAndUpdate(
    { providerCode: 'P0001' },
    { user: provider._id, providerName: 'Mahnoor Javed', providerCode: 'P0001', serviceId: 'S004', category: 'Home Services', areasServed: ['PECHS','Clifton','DHA','North Nazimabad'], ratingAvg: 4.9, yearsExperience: 7, verificationStatus: 'Verified' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const providerPackPath = 'C:\\Users\\MADINA ELECTRONICS\\Downloads\\Sahulat_Data_Pack\\Sahulat_Data_Pack\\clean\\providers.csv';
  if (fs.existsSync(providerPackPath)) {
    const lines = fs.readFileSync(providerPackPath, 'utf8').trim().split(/\r?\n/);
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      if (values.length < 9) continue;
      const [providerCode, providerName, serviceId, category, areasServed, ratingAvg, yearsExperience, verified] = values;
      if (providerCode === 'P0001') continue;
      const email = `provider.${providerCode.toLowerCase()}@sahulat.pk`;
      const providerUser = await User.findOneAndUpdate({ email }, { name: providerName, email, password, role: 'Provider', area: areasServed.split(';')[0], phone: '0300-0000000', walletBalance: 5000 }, { upsert: true, new: true, setDefaultsOnInsert: true });
      await ProviderProfile.findOneAndUpdate({ providerCode }, { user: providerUser._id, providerName, providerCode, serviceId, category, areasServed: areasServed.split(';').map(v => v.trim()), ratingAvg: Number(ratingAvg), yearsExperience: Number(yearsExperience), verificationStatus: verified === 'True' ? 'Verified' : 'Pending' }, { upsert: true, new: true, setDefaultsOnInsert: true });
    }
  }

  const doctor = await User.findOne({ email: 'doctor@sahulat.pk' });
  await ProviderProfile.findOneAndUpdate(
    { providerCode: 'DR0001' },
    { user: doctor._id, providerName: 'Dr. Sana Memon', providerCode: 'DR0001', serviceId: 'S007', category: 'Health', areasServed: ['Clifton','DHA','PECHS'], ratingAvg: 4.9, yearsExperience: 8, verificationStatus: 'Verified' },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log('Seeded demo accounts: customer, provider, doctor, admin');
  await mongoose.disconnect();
}

seed().catch(error => { console.error(error); process.exit(1); });
