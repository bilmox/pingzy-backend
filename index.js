require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// 1. Connection Logic
const dbURI = process.env.MONGO_URI;
mongoose.connect(dbURI)
  .then(() => console.log("🔥 Success! Pingzy is connected to MongoDB Atlas."))
  .catch((err) => console.log("❌ Connection Error:", err));

// 2. The Data Schema (How a user is stored)
const UserSchema = new mongoose.Schema({
  username: { type: String, unique: true, lowercase: true, trim: true },
  phoneNumber: String,
  clicks: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);

// 3. API Route: Register a User
app.post('/register', async (req, res) => {
  try {
    const { username, phoneNumber } = req.body;
    
    // Clean phone number (keep only digits)
    const cleanNumber = phoneNumber.replace(/\D/g, '');

    const newUser = new User({
      username: username,
      phoneNumber: cleanNumber
    });

    await newUser.save();
    res.status(201).json({ 
      success: true, 
      link: `http://localhost:5000/${username}` 
    });
  } catch (err) {
    res.status(400).json({ error: "Username taken or invalid data" });
  }
});

// 4. API Route: The Viral Redirect + Click Tracker
app.get('/:username', async (req, res) => {
  try {
    // Find user and add +1 to their click count
    const user = await User.findOneAndUpdate(
      { username: req.params.username.toLowerCase() },
      { $inc: { clicks: 1 } },
      { new: true }
    );

    if (user) {
      // Redirect using your specific WhatsApp link format
      res.redirect(`http://api.whatsapp.com/send?phone=${user.phoneNumber}`);
    } else {
      res.status(404).send("Pingzy user not found");
    }
  } catch (err) {
    res.status(500).send("Server Error");
  }
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Pingzy Server running on port ${PORT}`));