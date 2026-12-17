import { useEffect, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import AuthForm from './components/AuthForm.jsx';
import OmrSheet from './components/OmrSheet.jsx';
import ResultReview from './components/ResultReview.jsx';
import AttemptsDashboard from './components/AttemptsDashboard.jsx';
import AdminQuestionManager from './components/AdminQuestionManager.jsx';
import { api } from './api/client.js';

const CLASS_META = [
  { name: 'Class 9', level: 'SSC-I' },
  { name: 'Class 10', level: 'SSC-II' },
  { name: 'Class 11', level: 'HSSC-I' },
  { name: 'Class 12', level: 'HSSC-II' },
];

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [activeView, setActiveView] = useState('dashboard'); // dashboard | omr | result | admin

  const [selectedClass, setSelectedClass] = useState('Class 9');
  const [subjects, setSubjects] = useState([]);
  const [subjectsLoading, setSubjectsLoading] = useState(false);

  const [examMeta, setExamMeta] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [result, setResult] = useState(null);

  const [attempts, setAttempts] = useState([]);
  const [attemptsLoading, setAttemptsLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('eduprep_token');
    if (!token) {
      setBooting(false);
      return;
    }
    (async () => {
      try {
        const res = await api.me();
        setUser(res.user);
      } catch {
        localStorage.removeItem('eduprep_token');
        setUser(null);
      } finally {
        setBooting(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!user) return;
    loadSubjects(selectedClass);
    loadAttempts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function loadSubjects(className) {
    setSelectedClass(className);
    setSubjectsLoading(true);
    try {
      const res = await api.getSubjects(className);
      const list = Array.isArray(res)
        ? res
        : res.subjects || res.exams || res.data || [];
      setSubjects(list);
    } catch (err) {
      console.error('Failed to load subjects:', err);
      setSubjects([]);
    } finally {
      setSubjectsLoading(false);
    }
  }

  async function loadAttempts() {
    setAttemptsLoading(true);
    try {
      const res = await api.getAttempts();
      setAttempts(res.attempts || []);
    } catch (err) {
      console.error('Failed to load attempts:', err);
      setAttempts([]);
    } finally {
      setAttemptsLoading(false);
    }
  }

  async function handleLogin(payload) {
    const res = await api.login(payload);
    setUser(res.user);
    setActiveView('dashboard');
  }

  async function handleRegister(payload) {
    const res = await api.register(payload);
    setUser(res.user);
    setActiveView('dashboard');
  }

  async function handleLogout() {
    try {
      await api.logout();
    } catch {
      // Ignore backend logout errors (e.g. stateless JWT)
    } finally {
      localStorage.removeItem('eduprep_token');
      setUser(null);
      setActiveView('dashboard');
      setResult(null);
      setExamMeta(null);
      setQuestions([]);
      setAttempts([]);
    }
  }

  async function handleStartExam(subjectItem) {
    const subjectName = subjectItem.subjectName || subjectItem.subject || subjectItem.name;
    const durationSeconds = subjectItem.durationSeconds || 1200;
    try {
      const res = await api.getQuestions(selectedClass, subjectName);
      setExamMeta({ className: selectedClass, subjectName, durationSeconds });
      setQuestions(res.questions || []);
      setActiveView('omr');
      window.scrollTo(0, 0);
    } catch (err) {
      console.error('Failed to start exam:', err);
      alert(`Could not load questions: ${err.message}`);
    }
  }
async function handleSubmitExam(submission = {}) {
    try {
      const rawAnswers = submission.answers || [];
      const total = questions.length;

      // Map chosenIndex by questionId (or index fallback)
      const chosenMap = {};
      if (Array.isArray(rawAnswers)) {
        rawAnswers.forEach((entry, idx) => {
          if (entry && typeof entry === 'object') {
            if (entry.questionId) chosenMap[entry.questionId] = entry.chosenIndex;
            chosenMap[idx] = entry.chosenIndex;
          } else {
            chosenMap[idx] = entry;
          }
        });
      }

      // Build the review array expected by ResultReview.jsx and calculate score
      let score = 0;
      const review = questions.map((q, idx) => {
        const chosenIndex = Array.isArray(rawAnswers)
          ? (chosenMap[q._id] !== undefined ? chosenMap[q._id] : chosenMap[idx])
          : rawAnswers[q._id] ?? rawAnswers[idx] ?? null;

        const correctIndex = Number(q.correctIndex);
        const isCorrect =
          chosenIndex !== null &&
          chosenIndex !== undefined &&
          Number(chosenIndex) === correctIndex;

        if (isCorrect) score += 1;

        return {
          questionId: q._id || idx,
          questionText: q.questionText,
          options: q.options,
          chosenIndex: chosenIndex ?? null,
          correctIndex,
          isCorrect,
          explanation: q.explanation || '',
        };
      });

      const isAutoSubmitted = Boolean(submission.isAutoSubmitted ?? submission.autoSubmitted);

      const payload = {
        candidateName: (submission.candidateName || user?.fullName || '').trim(),
        rollNumber: String(submission.rollNumber || user?.rollNumber || '').trim(),
        className: examMeta.className,
        subjectName: examMeta.subjectName,
        score,
        totalQuestions: total,
        isAutoSubmitted,
        studentNote: String(submission.studentNote || '').trim(),
      };

      const res = await api.submitAttempt(payload);

      // Pass the exact shape ResultReview.jsx destructures
      setResult({
        ...res,
        score,
        total,
        className: examMeta.className,
        subjectName: examMeta.subjectName,
        autoSubmitted: isAutoSubmitted,
        review,
      });

      setActiveView('result');
      loadAttempts();
      window.scrollTo(0, 0);
    } catch (err) {
      console.error('Submit attempt failed:', err);
      alert(`Could not submit paper: ${err.message}`);
    }
  }
  if (booting) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontWeight: 700, color: '#0f294a' }}>
        Loading EduPrep FBISE Portal…
      </div>
    );
  }

  return (
    <>
      <Navbar
        user={user}
        activeView={activeView}
        onNavigate={setActiveView}
        onLogout={handleLogout}
      />

      {!user ? (
        <AuthForm onLogin={handleLogin} onRegister={handleRegister} />
      ) : (
        <main className="ep-container">
          {activeView === 'admin' && user.role === 'admin' && (
            <AdminQuestionManager />
          )}

          {activeView === 'omr' && examMeta && (
            <OmrSheet
              examMeta={examMeta}
              questions={questions}
              user={user}
              onSubmit={handleSubmitExam}
              onCancel={() => setActiveView('dashboard')}
            />
          )}

          {activeView === 'result' && result && (
            <ResultReview
              result={result}
              onRestart={() => setActiveView('dashboard')}
            />
          )}

          {activeView === 'dashboard' && (
            <>
              <div className="ep-hero">
                <div>
                  <h2>Practice Like It’s Exam Day</h2>
                  <p>
                    Attempt timed FBISE Section-A OMR bubble-sheet papers across all sciences and humanities subjects with instant grading &amp; explanations.
                  </p>
                </div>
                <div className="ep-hero-badge">
                  <strong>477 MCQs</strong>
                  Classes 9 – 12 Ready
                </div>
              </div>

              <div className="ep-section-label">1. Select Your Class</div>
              <div className="ep-class-grid">
                {CLASS_META.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    className={`ep-class-card ${selectedClass === c.name ? 'active' : ''}`}
                    onClick={() => loadSubjects(c.name)}
                  >
                    <div className="ep-class-level">{c.level}</div>
                    <div className="ep-class-name">{c.name}</div>
                  </button>
                ))}
              </div>

              <div className="ep-section-label">2. Select Subject — {selectedClass}</div>
              {subjectsLoading ? (
                <p style={{ fontSize: 13, color: '#64748b' }}>Loading subjects…</p>
              ) : (
                <div className="ep-subject-grid">
                  {subjects.map((sub, idx) => {
                    const name =
                      typeof sub === 'string'
                        ? sub
                        : sub.subjectName || sub.subject || sub.name || sub._id || `Subject ${idx + 1}`;
                    const count = typeof sub === 'object' ? sub.questionCount ?? sub.count ?? 0 : 0;
                    const mins = Math.round(((typeof sub === 'object' && sub.durationSeconds) || 1200) / 60);

                    return (
                      <button
                        key={`${name}-${idx}`}
                        type="button"
                        className="ep-subject-card"
                        onClick={() =>
                          handleStartExam(
                            typeof sub === 'string'
                              ? { subjectName: sub }
                              : { ...sub, subjectName: name }
                          )
                        }
                      >
                        <div className="ep-subject-title">{name}</div>
                        <div className="ep-subject-meta">
                          {count > 0 && <span className="ep-pill">{count} MCQs</span>}
                          <span className="ep-pill">{mins} min</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <AttemptsDashboard
                attempts={attempts}
                loading={attemptsLoading}
                onUpdateNote={async (id, note) => {
                  await api.updateAttemptNote(id, note);
                  await loadAttempts();
                }}
                onDelete={async (id) => {
                  await api.deleteAttempt(id);
                  await loadAttempts();
                }}
              />
            </>
          )}
        </main>
      )}
    </>
  );
}