require('dotenv').config();
const connectDB = require('../src/config/database');
const User = require('../src/models/User');
const seedDemoData = require('../src/config/seed');
const { attachDemoFriendToUser } = require('../src/config/demoFriend');

const run = async () => {
  await connectDB();
  await seedDemoData();

  const users = await User.find({ email: { $ne: 'friend@emergencysos.com' } });
  for (const user of users) {
    await attachDemoFriendToUser(user);
    console.log('Linked demo friend to:', user.email);
  }

  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
