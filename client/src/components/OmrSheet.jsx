import { useEffect, useState } from 'react';

const LABELS = ['A', 'B', 'C', 'D'];
const hasUrdu = (text) => /[\u0600-\u06FF]/.test(text || '');

export default function OmrSheet({
  examMeta,
  questions,
  user,
  onSubmit,
  onCancel,
}) {
  const [answers, setAnswers] = useState(() => Array(questions.length).fill(null));
  const [timeLeft, setTimeLeft] = useState(examMeta.durationSeconds || 1200);
  const [strictLock, setStrictLock] = useState(false); // Optional strict FBISE lock
  const [candidateName, setCandidateName] = useState(user?.fullName || '');
  const [rollNumber, setRollNumber] = useState(user?.rollNumber || '');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Countdown timer with auto-submit
  useEffect(() => {
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          handleFinalSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filledCount = answers.filter((a) => a !== null).length;
  const pct = Math.round((filledCount / Math.max(questions.length, 1)) * 100);

  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const secs = String(timeLeft % 60).padStart(2, '0');
  const timerClass =
    timeLeft <= 30 ? 'omr-timer danger' : timeLeft <= 120 ? 'omr-timer warn' : 'omr-timer';

  function selectBubble(qIdx, optIdx) {
    if (strictLock && answers[qIdx] !== null) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[qIdx] = optIdx;
      return next;
    });
  }

  async function handleFinalSubmit(autoSubmitted = false) {
    if (!autoSubmitted) {
      if (candidateName.trim().length < 3) {
        setFormError('Please enter your full name (at least 3 characters).');
        return;
      }
      if (!/^[0-9]{6}$/.test(rollNumber.trim())) {
        setFormError('Please enter a valid 6-digit FBISE Roll Number.');
        return;
      }
    }
    setFormError('');
    setSubmitting(true);
    try {
      await onSubmit({
        autoSubmitted,
        answers: questions.map((q, idx) => ({
          questionId: q._id,
          chosenIndex: answers[idx],
        })),
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="omr-shell" aria-label="FBISE OMR Bubble Sheet">
      {/* Paper Header */}
      <div className="omr-top-strip">
        <div>
          <div className="omr-board-name">
            Federal Board of Intermediate &amp; Secondary Education (FBISE) — Section-A
          </div>
          <h2 className="omr-paper-title">
            {examMeta.className} — {examMeta.subjectName} Objective Paper
          </h2>
        </div>
        <button type="button" className="ep-btn-ghost" onClick={onCancel}>
          ← Back to Subjects
        </button>
      </div>

      {/* Sticky Progress + Timer */}
      <div className="omr-sticky-bar">
        <div className="omr-progress-wrap">
          <div className="omr-progress-label">
            <span>Bubbles Filled: {filledCount} / {questions.length}</span>
            <span>{pct}%</span>
          </div>
          <div className="omr-progress-track">
            <div className="omr-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className={timerClass} aria-live="polite">
          ⏱ {mins}:{secs}
        </div>
      </div>

      {/* Candidate Details Strip */}
      <div className="omr-candidate-strip">
        <div className="omr-field">
          <label htmlFor="omr-name">Candidate Full Name</label>
          <input
            id="omr-name"
            type="text"
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
            placeholder="e.g., Ahmad Riasat"
          />
        </div>
        <div className="omr-field">
          <label htmlFor="omr-roll">Roll Number (6 Digits)</label>
          <input
            id="omr-roll"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            placeholder="e.g., 100001"
          />
        </div>
        <label className="omr-mode-toggle" title="In strict FBISE mode, filled bubbles cannot be changed">
          <input
            type="checkbox"
            checked={strictLock}
            onChange={(e) => setStrictLock(e.target.checked)}
          />
          Strict Lock Mode
        </label>
      </div>

      <div className="omr-note">
        <strong>Instructions:</strong> Fill the circle corresponding to the correct option (A, B, C, or D). Each MCQ carries 1 mark. Sheet auto-submits when the timer reaches 00:00.
      </div>

      {formError && (
        <div className="omr-error-banner" role="alert">
          {formError}
        </div>
      )}

      {/* OMR Bubble Table */}
      <div className="omr-table-scroll">
        <table className="omr-table">
          <thead>
            <tr>
              <th rowSpan={2}>S#</th>
              <th rowSpan={2}>Question Statement</th>
              <th colSpan={4}>Options</th>
              <th colSpan={4} className="col-bubble-group">Fill Bubble</th>
            </tr>
            <tr>
              <th>(A)</th>
              <th>(B)</th>
              <th>(C)</th>
              <th>(D)</th>
              <th className="col-bubble-group">(A)</th>
              <th className="col-bubble-group">(B)</th>
              <th className="col-bubble-group">(C)</th>
              <th className="col-bubble-group">(D)</th>
            </tr>
          </thead>
          <tbody>
            {questions.map((q, qIdx) => {
              const chosen = answers[qIdx];
              const isRtl = hasUrdu(q.questionText);
              return (
                <tr key={q._id || qIdx} className={chosen !== null ? 'answered' : ''}>
                  <td className="omr-sno">{qIdx + 1}</td>
                  <td
                    className="omr-q-text"
                    dir={isRtl ? 'rtl' : 'ltr'}
                    dangerouslySetInnerHTML={{ __html: q.questionText }}
                  />
                  {q.options.map((opt, optIdx) => (
                    <td
                      key={optIdx}
                      className="omr-opt-text"
                      dir={hasUrdu(opt) ? 'rtl' : 'ltr'}
                    >
                      {opt}
                    </td>
                  ))}
                  {LABELS.map((lbl, optIdx) => {
                    const isFilled = chosen === optIdx;
                    const locked = strictLock && chosen !== null;
                    return (
                      <td
                        key={lbl}
                        className={`omr-bubble-cell ${optIdx === 0 ? 'first-bubble' : ''}`}
                      >
                        <button
                          type="button"
                          className={`omr-bubble ${isFilled ? 'filled' : ''}`}
                          disabled={locked}
                          aria-label={`Question ${qIdx + 1} Option ${lbl}`}
                          aria-pressed={isFilled}
                          onClick={() => selectBubble(qIdx, optIdx)}
                        >
                          {lbl}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="omr-footer">
        <span className="omr-footer-status">
          {questions.length - filledCount === 0
            ? 'All bubbles filled — ready to submit!'
            : `${questions.length - filledCount} question(s) still unfilled.`}
        </span>
        <button
          type="button"
          className="ep-btn-primary"
          disabled={submitting}
          onClick={() => handleFinalSubmit(false)}
        >
          {submitting ? 'Submitting Answer Sheet…' : 'Submit Objective Paper'}
        </button>
      </div>
    </section>
  );
}