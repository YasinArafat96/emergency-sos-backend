require('dotenv').config();
const connectDB = require('../src/config/database');
const User = require('../src/models/User');
const Chat = require('../src/models/Chat');

const run = async () => {
  await connectDB();
  const oldFriend = await User.findOne({ email: 'friend@emergencysos.com' });
  if (oldFriend) {
    await Chat.deleteMany({ participants: oldFriend._id });
    await User.deleteOne({ _id: oldFriend._id });
    console.log('Old demo friend + chats removed');
  }
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});