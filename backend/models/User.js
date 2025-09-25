const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String },
  email: { type: String, unique: true, required: true },
  password: { type: String, required: true },
  role: { type: String, enum: ["candidate", "recruiter"], default: "candidate" },
}, { timestamps: true });

module.exports = mongoose.model("User", userSchema);
