import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import app from '../server.js';
import User from '../models/User.js';
import Attempt from '../models/Attempt.js';

let server;
let baseUrl;
let studentAToken;
let studentBToken;
let createdAttemptId;

before(async () => {
  process.env.JWT_SECRET = 'test_secret_key_2026';
  await mongoose.connect('mongodb://127.0.0.1:27017/eduprep_fbise_test');
  await User.deleteMany({});
  await Attempt.deleteMany({});

  const hash = await bcrypt.hash('Student@123', 10);
  await User.create([
    { fullName: 'Student One', rollNumber: '111111', passwordHash: hash, role: 'student' },
    { fullName: 'Student Two', rollNumber: '222222', passwordHash: hash, role: 'student' },
  ]);

  server = app.listen(0);
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const loginA = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rollNumber: '111111', password: 'Student@123' }),
  }).then((r) => r.json());
  studentAToken = loginA.token;

  const loginB = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rollNumber: '222222', password: 'Student@123' }),
  }).then((r) => r.json());
  studentBToken = loginB.token;
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

test('1. Normal Operation: Student A creates an OMR attempt (201)', async () => {
  const res = await fetch(`${baseUrl}/api/attempts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentAToken}` },
    body: JSON.stringify({
      candidateName: 'Student One',
      rollNumber: '111111',
      className: 'Class 11',
      subjectName: 'Islamiyat',
      score: 4,
      totalQuestions: 5,
      studentNote: 'Revise Surah verses',
    }),
  });
  const data = await res.json();
  assert.equal(res.status, 201);
  assert.equal(data.ok, true);
  createdAttemptId = data.attempt._id;
});

test('2. Validation Error: Rejects invalid roll number on manual submit (422)', async () => {
  const res = await fetch(`${baseUrl}/api/attempts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentAToken}` },
    body: JSON.stringify({
      candidateName: 'Student One',
      rollNumber: '12',
      className: 'Class 12',
      subjectName: 'Pakistan Studies',
      score: 3,
      totalQuestions: 5,
    }),
  });
  assert.equal(res.status, 422);
});

test('3. Ownership Protection: Student B cannot delete Student A attempt (403)', async () => {
  const res = await fetch(`${baseUrl}/api/attempts/${createdAttemptId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${studentBToken}` },
  });
  assert.equal(res.status, 403);
});

test('4. Role-Based Access: Student cannot create a question in bank (403)', async () => {
  const res = await fetch(`${baseUrl}/api/questions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${studentAToken}` },
    body: JSON.stringify({
      className: 'Class 9',
      subjectName: 'Urdu',
      questionText: 'Unauthorized test question?',
      options: ['A', 'B', 'C', 'D'],
      correctIndex: 0,
    }),
  });
  assert.equal(res.status, 403);
});