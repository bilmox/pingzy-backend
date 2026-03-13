require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// 1. Database Connection
const dbURI = process.env.MONGO_URI;
mongoose.connect(dbURI)
  .then(() => console.log("🔥 Success! Pingzy is connected to MongoDB Atlas."))
  .catch((err) => console.log("❌ Connection Error:", err));

// 2. Data Schema
const UserSchema = new mongoose.Schema({
  username: { type: String, unique: true, lowercase: true, trim: true, required: true },
  phoneNumber: { type: String, required: true },
  clicks: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', UserSchema);

// 3. Home Route (To check if API is live)
app.get('/', (req, res) => {
  res.send("🚀 Pingzy API is live and running! Use /register to create a profile.");
});

// 4. API Route: Register a User
app.post('/register', async (req, res) => {
  try {
    const { username, phoneNumber } = req.body;

    if (!username || !phoneNumber) {
      return res.status(400).json({ error: "Username and Phone Number are required." });
    }

    // Clean phone number (keep only digits)
    const cleanNumber = phoneNumber.replace(/\D/g, '');

    const newUser = new User({
      username: username.trim(),
      phoneNumber: cleanNumber
    });

    await newUser.save();

    // Detect host dynamically (Works for localhost and Render)
    const host = req.get('host');
    const protocol = req.protocol === 'http' && host.includes('render') ? 'https' : req.protocol;

    res.status(201).json({ 
      success: true, 
      username: username,
      shareableLink: `${protocol}://${host}/${username.toLowerCase()}` 
    });
  } catch (err) {
    if (err.code === 11000) {
      res.status(400).json({ error: "Username already taken. Pick a unique one!" });
    } else {
      res.status(500).json({ error: "Server Error. Please try again." });
    }
  }
});

// 5. API Route: The Viral Redirect + Click Tracker
app.get('/:username', async (req, res) => {
  try {
    const usernameParam = req.params.username.toLowerCase();

    // Find user and increment click count
    const user = await User.findOneAndUpdate(
      { username: usernameParam },
      { $inc: { clicks: 1 } },
      { new: true }
    );

    if (user) {
      // Direct redirect to WhatsApp using the official API link
      res.redirect(`http://api.whatsapp.com/send?phone=${user.phoneNumber}`);
    } else {
      res.status(404).send(`
        <div style="text-align:center; margin-top:50px; font-family:sans-serif;">
          <h1>404 - User Not Found</h1>
          <p>The Pingzy profile <b>${usernameParam}</b> does not exist.</p>
          <a href="/">Go to Pingzy</a>
        </div>
      `);
    }
  } catch (err) {
    res.status(500).send("Server Error");
  }
});

// 6. Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Pingzy Server running on port ${PORT}`));