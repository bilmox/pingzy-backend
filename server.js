const express = require('express');
const mongoose = require('mongoose');
const User = require('./models/User');
const app = express();

app.use(express.json());

// 1. Create a Pingzy Profile (Registration)
app.post('/api/register', async (req, res) => {
  try {
    const { username, phoneNumber } = req.body;
    const newUser = new User({ username, phoneNumber });
    await newUser.save();
    res.status(201).json({ message: "Profile created!", link: `pingzy.app/${username}` });
  } catch (err) {
    res.status(400).json({ error: "Username already taken or invalid data." });
  }
});

app.get('/:username', async (req, res) => {
  try {
    const user = await User.findOneAndUpdate(
      { username: req.params.username.toLowerCase() },
      { $inc: { clicks: 1 } }
    );

    if (user) {
      // Check if the user has a primary template, otherwise just send the number
      const templateText = user.templates.length > 0 ? user.templates[0].content : "";
      
      // Construct the URL using your preferred link
      const baseUrl = `http://api.whatsapp.com/send?phone=${user.phoneNumber}`;
      
      // If there is a template, encode it and append it
      const finalUrl = templateText 
        ? `${baseUrl}&text=${encodeURIComponent(templateText)}` 
        : baseUrl;

      return res.redirect(finalUrl);
    } else {
      res.status(404).send("Pingzy user not found.");
    }
  } catch (err) {
    res.status(500).send("Server Error");
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Pingzy Backend running on port ${PORT}`));