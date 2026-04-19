const mongoose = require('mongoose');
const User = require('./server/models/User');
const VerificationRequest = require('./server/models/VerificationRequest');
require('dotenv').config({path: './server/.env'});

mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/dpms').then(async () => {
  const reqs = await VerificationRequest.find();
  console.log('Total Requests:', reqs.length);
  if (reqs.length > 0) {
      const first = reqs[0];
      console.log('First request:', first);
      try {
          first.status = 'Verified';
          await first.save();
          console.log('Save successful!');
          await User.findByIdAndUpdate(first.userId, { $set: { isVerified: true } });
          console.log('User update successful!');
      } catch (err) {
          console.log('ERROR:', err);
      }
  }
  process.exit(0);
}).catch(console.log);
