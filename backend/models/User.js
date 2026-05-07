const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    branch: { type: String, trim: true, default: '' },
    semester: { type: Number, min: 1, max: 12 },
    subjects: [{ type: String, trim: true }],
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    lastLoginAt: { type: Date }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('User', userSchema);
