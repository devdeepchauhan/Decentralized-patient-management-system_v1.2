const mongoose = require('mongoose');
const User = require('./models/User');
const VerificationRequest = require('./models/VerificationRequest');
require('dotenv').config();

mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/dpms').then(async () => {
  const reqs = await VerificationRequest.find();
  console.log('Total Requests:', reqs.length);
  if (reqs.length > 0) {
      console.log('Requests: ', reqs);
      const request = await VerificationRequest.findById(reqs[0]._id);
      
      console.log('Calling save...');
      request.status = 'Verified';
      try {
        await request.save();
        console.log('Saved Request Successfully!');
      } catch (e) {
        console.error('Save failed:', e.message);
      }
      
      try {
        const u = await User.findByIdAndUpdate(request.userId, { $set: { isVerified: true } });
        console.log('User update successful!', !!u);
      } catch (err) {
          console.log('ERROR:', err);
      }
  } else {
      console.log("No VerificationRequests found!");
  }
  process.exit(0);
}).catch(console.log);
