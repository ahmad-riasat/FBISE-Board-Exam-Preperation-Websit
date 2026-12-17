import mongoose from 'mongoose';

const attemptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    candidateName: { type: String, required: true, trim: true },
    rollNumber: { type: String, required: true, trim: true },
    className: { type: String, required: true, enum: ['Class 9', 'Class 10', 'Class 11', 'Class 12'] },
    subjectName: { type: String, required: true, trim: true },
    score: { type: Number, required: true, min: 0 },
    totalQuestions: { type: Number, required: true, min: 1 },
    accuracyPercent: { type: Number, required: true, min: 0, max: 100 },
    isAutoSubmitted: { type: Boolean, default: false },
    studentNote: { type: String, default: '', maxlength: 200, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('Attempt', attemptSchema);