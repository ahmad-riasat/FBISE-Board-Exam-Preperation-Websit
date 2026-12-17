import mongoose from 'mongoose';

const ALLOWED_SUBJECTS_BY_CLASS = {
  'Class 9': ['Computer Science', 'Biology', 'Mathematics', 'Physics', 'Chemistry', 'English', 'Urdu', 'Islamiyat', 'Pakistan Studies'],
  'Class 10': ['Computer Science', 'Biology', 'Mathematics', 'Physics', 'Chemistry', 'English', 'Urdu', 'Islamiyat', 'Pakistan Studies'],
  'Class 11': ['Computer Science', 'Biology', 'Mathematics', 'Physics', 'Chemistry', 'English', 'Urdu', 'Islamiyat'],
  'Class 12': ['Computer Science', 'Biology', 'Mathematics', 'Physics', 'Chemistry', 'English', 'Urdu', 'Pakistan Studies'],
};

const questionSchema = new mongoose.Schema(
  {
    className: {
      type: String,
      required: true,
      enum: ['Class 9', 'Class 10', 'Class 11', 'Class 12'],
    },
    subjectName: {
      type: String,
      required: true,
      validate: {
        validator(val) {
          return (ALLOWED_SUBJECTS_BY_CLASS[this.className] || []).includes(val);
        },
        message: (props) => `${props.value} is not an FBISE subject for ${props.instance.className}.`,
      },
    },
    durationSeconds: {
      type: Number,
      default: 1200,
      min: 60,
      max: 3600,
    },
    questionText: {
      type: String,
      required: true,
      trim: true,
      minlength: 5,
    },
    options: {
      type: [String],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length === 4 && arr.every((o) => o.trim().length > 0),
        message: 'Exactly 4 non-empty options (A–D) are required.',
      },
    },
    correctIndex: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
    },
    explanation: {
      type: String,
      default: '',
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

export { ALLOWED_SUBJECTS_BY_CLASS };
export default mongoose.model('Question', questionSchema);