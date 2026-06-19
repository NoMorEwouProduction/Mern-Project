const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Import database connection
const { connectDB, getDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Global variable to store db reference
let db;

// Connect to MongoDB when server starts
connectDB()
  .then(({ db: database }) => {
    db = database;
    console.log('✅ Database connection established and ready');
  })
  .catch(err => {
    console.error('❌ Failed to establish database connection');
    console.error(err.message);
    // Don't exit - server can still run with limited functionality
  });

// Test Route
app.get('/', (req, res) => {
  res.json({ 
    message: 'Backend server is running!',
    status: db ? '✅ Database connected' : '⚠️ Database not connected',
    timestamp: new Date().toISOString()
  });
});

// User Routes
app.get('/api/users', async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database not connected' });
    }
    
    const users = await db.collection('users').find({}).toArray();
    res.json(users);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/users', async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database not connected' });
    }
    
    const { name, email, age } = req.body;
    
    // Validation
    if (!name || !email || !age) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    const newUser = {
      name,
      email,
      age: parseInt(age),
      createdAt: new Date()
    };
    
    const result = await db.collection('users').insertOne(newUser);
    res.status(201).json({ ...newUser, _id: result.insertedId });
  } catch (err) {
    console.error('Error creating user:', err);
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/users/:id', async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database not connected' });
    }
    
    const { id } = req.params;
    const { name, email, age } = req.body;
    const { ObjectId } = require('mongodb');
    
    const updatedUser = {
      name,
      email,
      age: parseInt(age),
      updatedAt: new Date()
    };
    
    const result = await db.collection('users').updateOne(
      { _id: new ObjectId(id) },
      { $set: updatedUser }
    );
    
    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ message: 'User updated successfully' });
  } catch (err) {
    console.error('Error updating user:', err);
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/users/:id', async (req, res) => {
  try {
    if (!db) {
      return res.status(503).json({ error: 'Database not connected' });
    }
    
    const { id } = req.params;
    const { ObjectId } = require('mongodb');
    
    const result = await db.collection('users').deleteOne(
      { _id: new ObjectId(id) }
    );
    
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ error: err.message });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 Environment: ${process.env.NODE_ENV || 'development'}`);
});