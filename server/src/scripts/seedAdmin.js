/**
 * Promote an existing account to admin. This is the only way to create the
 * first admin: public sign-up always creates regular users.
 *
 *   npm run seed:admin -- person@university.edu
 *
 * It needs shell access to the server and the database credentials, so it is
 * protected by whatever protects those.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

(async () => {
  const email = (process.argv[2] || '').trim().toLowerCase();
  if (!email) {
    console.error('Usage: npm run seed:admin -- user@example.com');
    process.exit(1);
  }
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is missing. Set it in server/.env.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    const user = await User.findOneAndUpdate({ email }, { $set: { role: 'admin' } }, { new: true });
    if (!user) {
      console.error(`No account found for ${email}. Sign up through the site first, then run this again.`);
      process.exitCode = 1;
    } else {
      console.log(`Promoted ${user.email} to admin.`);
    }
  } catch (error) {
    console.error('Could not promote user:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
