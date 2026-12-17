import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Question from '../models/Question.js';
import { EXTRA_SUBJECT_BANK } from './extraSubjects.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function runSeed() {
  await connectDB(process.env.MONGO_URI);

  await User.deleteMany({});
  await Question.deleteMany({});

  const demoHash = await bcrypt.hash('Demo@1234', 10);
  const users = await User.create([
    { fullName: 'Demo Teacher', rollNumber: '000000', passwordHash: demoHash, role: 'admin' },
    { fullName: 'Ahmad',        rollNumber: '100001', passwordHash: demoHash, role: 'student' },
    { fullName: 'Ali',          rollNumber: '100002', passwordHash: demoHash, role: 'student' },
    { fullName: 'Hammad',       rollNumber: '100003', passwordHash: demoHash, role: 'student' },
    { fullName: 'Abdullah',     rollNumber: '100004', passwordHash: demoHash, role: 'student' },
    { fullName: 'Zoya',         rollNumber: '100005', passwordHash: demoHash, role: 'student' },
    { fullName: 'Zoha',         rollNumber: '100006', passwordHash: demoHash, role: 'student' },
  ]);
  const adminUser = users[0];

  const docs = [];

  // 1. Import existing Assignment 2 MCQs from quiz-data.json
  const jsonPath = path.join(__dirname, 'quiz-data.json');
  if (fs.existsSync(jsonPath)) {
    const legacyData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
    for (const [className, subjects] of Object.entries(legacyData)) {
      for (const [subjectName, exam] of Object.entries(subjects)) {
        for (const q of exam.questions) {
          docs.push({
            className,
            subjectName,
            durationSeconds: exam.duration || 1200,
            questionText: q.question,
            options: q.options,
            correctIndex: q.answer,
            explanation: q.explanation || '',
            createdBy: adminUser._id,
          });
        }
      }
    }
    console.log(`Loaded ${docs.length} existing MCQs from quiz-data.json`);
  }

  // 2. Append 180 unique class-specific MCQs (Eng 15x4, Urdu 15x4, Isl 10x3, PakSt 10x3)
  let addedCount = 0;
  for (const [className, subjects] of Object.entries(EXTRA_SUBJECT_BANK)) {
    const durationSeconds = className === 'Class 11' || className === 'Class 12' ? 1500 : 1200;
    for (const [subjectName, questions] of Object.entries(subjects)) {
      for (const q of questions) {
        docs.push({
          ...q,
          className,
          subjectName,
          durationSeconds,
          createdBy: adminUser._id,
        });
        addedCount++;
      }
    }
  }

  await Question.insertMany(docs);
  console.log(`Added ${addedCount} unique humanities MCQs. Total saved in MongoDB: ${docs.length}`);
  process.exit(0);
}

runSeed();