const { MongoClient } = require('mongodb');
const dns = require('dns');
require('dotenv').config();

// Custom DNS resolver using Google DNS
const resolver = new dns.Resolver();
resolver.setServers(['8.8.8.8', '8.8.4.4']);

// Override DNS resolution ONLY for MongoDB connections
const originalResolveSrv = dns.resolveSrv;

dns.resolveSrv = function(name, callback) {
  if (name.includes('mongodb.net')) {
    console.log('🔍 Using Google DNS for:', name);
    return resolver.resolveSrv(name, callback);
  }
  return originalResolveSrv.call(this, name, callback);
};

// Also handle promise version
dns.promises.resolveSrv = function(name) {
  if (name.includes('mongodb.net')) {
    console.log('🔍 Using Google DNS for:', name);
    return resolver.promises.resolveSrv(name);
  }
  return originalResolveSrv.call(this, name);
};

console.log('✅ Custom DNS resolver initialized (Google DNS 8.8.8.8)');

let client = null;
let db = null;

async function connectDB() {
  try {
    console.log('📡 Connecting to MongoDB Atlas...');
    
    // Create MongoDB client with options
    client = new MongoClient(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 30000,
      connectTimeoutMS: 30000,
      socketTimeoutMS: 45000,
      family: 4, // Force IPv4
      retryWrites: true,
      w: 'majority'
    });
    
    // Connect to the server
    await client.connect();
    
    // Get database name from URI or use default
    const dbName = process.env.DB_NAME || 'myapp_db';
    db = client.db(dbName);
    
    console.log(`✅ Connected to MongoDB Atlas successfully!`);
    console.log(`📦 Database: ${dbName}`);
    console.log(`🔗 Connection state: ${client.topology.isConnected() ? 'Connected' : 'Disconnected'}`);
    
    return { client, db };
  } catch (err) {
    console.error('❌ MongoDB connection error:');
    console.error(`   Error: ${err.message}`);
    console.error(`   Code: ${err.code || 'N/A'}`);
    
    if (err.message.includes('ECONNREFUSED')) {
      console.log('\n💡 Troubleshooting tips:');
      console.log('1. Check your internet connection');
      console.log('2. Verify your IP is whitelisted in Atlas');
      console.log('3. Check if your cluster is active');
      console.log('4. Verify your username and password are correct');
    }
    
    throw err;
  }
}

function getClient() {
  if (!client) {
    throw new Error('Database not connected. Call connectDB() first.');
  }
  return client;
}

function getDb() {
  if (!db) {
    throw new Error('Database not connected. Call connectDB() first.');
  }
  return db;
}

async function disconnectDB() {
  if (client) {
    await client.close();
    client = null;
    db = null;
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Handle application shutdown
process.on('SIGINT', async () => {
  console.log('\n👋 Received SIGINT. Closing MongoDB connection...');
  await disconnectDB();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n👋 Received SIGTERM. Closing MongoDB connection...');
  await disconnectDB();
  process.exit(0);
});

// EXPORT ALL FUNCTIONS - THIS IS THE IMPORTANT PART
module.exports = { 
  connectDB, 
  getClient, 
  getDb, 
  disconnectDB 
};