const mongoose = require('mongoose');

const typeBreakdownSchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    marksPercentage: { type: Number, required: true },
    weightedPercentage: { type: Number, required: true }
  },
  { _id: false }
);

const subjectAnalysisSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    code: { type: String, default: 'N/A' },
    percentage: { type: Number, required: true },
    marksPercentage: { type: Number, required: true },
    weightedPercentage: { type: Number, required: true },
    strength: { type: String, enum: ['Strong', 'Average', 'Weak'], required: true },
    suggestions: [{ type: String }],
    recommendedTopics: [{ type: String }],
    weakAreas: [{ type: String }],
    typeBreakdown: [typeBreakdownSchema]
  },
  { _id: false }
);

const rawMarkSchema = new mongoose.Schema(
  {
    subjectCode: { type: String, default: 'N/A' },
    subjectName: { type: String, required: true },
    type: { type: String, required: true },
    marksObtained: { type: Number, required: true },
    marksTotal: { type: Number, required: true },
    weightObtained: { type: Number, required: true },
    weightTotal: { type: Number, required: true }
  },
  { _id: false }
);

const uploadRecordSchema = new mongoose.Schema(
  {
    fileName: { type: String, required: true },
    mimeType: { type: String, required: true },
    uploadedBy: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      name: String,
      email: String,
      role: String
    },
    overallPercentage: { type: Number, required: true },
    weakSubjects: [{ type: String }],
    strongSubjects: [{ type: String }],
    subjects: [subjectAnalysisSchema],
    rawMarks: [rawMarkSchema],
    metadata: {
      totalValidRows: { type: Number, default: 0 },
      totalMalformedRows: { type: Number, default: 0 },
      malformedRows: [
        {
          row: Number,
          subjectName: String,
          reason: String
        }
      ]
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('UploadRecord', uploadRecordSchema);
