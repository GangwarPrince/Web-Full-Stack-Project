const mongoose = require('mongoose');

const markEntrySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subject: { type: String, required: true, trim: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    examDate: { type: Date, default: Date.now },
    source: { type: String, enum: ['manual', 'excel'], default: 'manual' },
    semester: { type: Number, min: 1, max: 12 }
  },
  {
    timestamps: true
  }
);

markEntrySchema.index({ userId: 1, subject: 1, examDate: -1 });

module.exports = mongoose.model('MarkEntry', markEntrySchema);
