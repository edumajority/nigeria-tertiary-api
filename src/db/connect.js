const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not defined in environment");

  try {
    await mongoose.connect(uri);
    console.log("✅ MongoDB connected:", mongoose.connection.db.databaseName);
    mongoose.connection.on("disconnected", () =>
      console.warn("Mongoose disconnected")
    );
    mongoose.connection.on("reconnected", () =>
      console.log("Mongoose reconnected")
    );
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err.message || err);
    throw err;
  }
}

module.exports = connectDB;
