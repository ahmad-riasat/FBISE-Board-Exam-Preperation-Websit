import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

const CLASSES = ['Class 9', 'Class 10', 'Class 11', 'Class 12'];
const LABELS = ['A', 'B', 'C', 'D'];
const hasUrdu = (text) => /[\u0600-\u06FF]/.test(text || '');

const EMPTY_FORM = {
  className: 'Class 9',
  subjectName: '',
  questionText: '',
  options: ['', '', '', ''],
  correctIndex: 0,
  explanation: '',
};

export default function AdminQuestionManager() {
  const [filterClass, setFilterClass] = useState('Class 9');
  const [filterSubject, setFilterSubject] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Load subjects whenever filterClass changes
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.getSubjects(filterClass);
        const list = res.subjects || res.exams || [];
        if (!active) return;
        setSubjects(list);
        const firstSub = list[0]?.subjectName || list[0]?.subject || '';
        setFilterSubject(firstSub);
        setForm((prev) => ({
          ...prev,
          className: filterClass,
          subjectName: editingId ? prev.subjectName : firstSub,
        }));
      } catch (err) {
        if (active) setError(err.message || 'Failed to load subjects.');
      }
    })();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterClass]);

  // Load questions whenever filterClass or filterSubject changes
  useEffect(() => {
    if (!filterSubject) {
      setQuestions([]);
      return;
    }
    loadQuestions(filterClass, filterSubject);
  }, [filterClass, filterSubject]);

  async function loadQuestions(cls, sub) {
    setLoading(true);
    setError('');
    try {
      const res = await api.getQuestions(cls, sub);
      setQuestions(res.questions || []);
    } catch (err) {
      setError(err.message || 'Failed to load questions.');
    } finally {
      setLoading(false);
    }
  }

  function updateOption(idx, val) {
    setForm((prev) => {
      const next = [...prev.options];
      next[idx] = val;
      return { ...prev, options: next };
    });
  }

  function startEdit(q) {
    setEditingId(q._id);
    setForm({
      className: q.className || filterClass,
      subjectName: q.subjectName || filterSubject,
      questionText: q.questionText || '',
      options: q.options?.length === 4 ? [...q.options] : ['', '', '', ''],
      correctIndex: q.correctIndex ?? 0,
      explanation: q.explanation || '',
    });
    setStatusMsg('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, className: filterClass, subjectName: filterSubject });
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setStatusMsg('');

    if (!form.subjectName.trim()) {
      setError('Please enter a subject name.');
      return;
    }
    if (!form.questionText.trim()) {
      setError('Please enter the question statement.');
      return;
    }
    if (form.options.some((opt) => !opt.trim())) {
      setError('Please fill in all 4 options (A, B, C, and D).');
      return;
    }

    const payload = {
      className: form.className,
      subjectName: form.subjectName.trim(),
      questionText: form.questionText.trim(),
      options: form.options.map((o) => o.trim()),
      correctIndex: Number(form.correctIndex),
      explanation: form.explanation.trim(),
    };

    setSaving(true);
    try {
      if (editingId) {
        await api.updateQuestion(editingId, payload);
        setStatusMsg('Question updated successfully.');
      } else {
        await api.createQuestion(payload);
        setStatusMsg('New MCQ added to the bank.');
      }
      setEditingId(null);
      setForm({ ...EMPTY_FORM, className: filterClass, subjectName: payload.subjectName });
      if (payload.className === filterClass && payload.subjectName === filterSubject) {
        await loadQuestions(filterClass, filterSubject);
      } else {
        setFilterClass(payload.className);
        setFilterSubject(payload.subjectName);
      }
    } catch (err) {
      setError(err.message || 'Could not save question.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Delete this MCQ permanently?')) return;
    setError('');
    setStatusMsg('');
    try {
      await api.deleteQuestion(id);
      setStatusMsg('Question deleted.');
      setQuestions((prev) => prev.filter((q) => q._id !== id));
    } catch (err) {
      setError(err.message || 'Could not delete question.');
    }
  }

  return (
    <section aria-label="Admin Question Manager">
      <div className="ep-hero" style={{ marginBottom: 20 }}>
        <div>
          <h2>Admin Question Manager</h2>
          <p>Add, edit, or remove FBISE Section-A MCQs across Classes 9 – 12.</p>
        </div>
        <div className="ep-hero-badge">
          <strong>{questions.length}</strong>
          Loaded in {filterSubject || '—'}
        </div>
      </div>

      {/* Add / Edit Form */}
      <div className="ep-review-card" style={{ padding: 20, marginBottom: 24 }}>
        <div className="ep-section-label" style={{ marginTop: 0 }}>
          {editingId ? 'Edit Existing MCQ' : 'Add New MCQ'}
        </div>

        {error && (
          <div className="omr-error-banner" role="alert" style={{ marginBottom: 12, borderRadius: 6 }}>
            {error}
          </div>
        )}
        {statusMsg && (
          <div
            style={{
              background: '#dcfce7',
              color: '#166534',
              padding: '9px 12px',
              borderRadius: 6,
              fontSize: 13,
              fontWeight: 700,
              marginBottom: 12,
            }}
          >
            {statusMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div className="omr-field">
              <label htmlFor="adm-class">Class</label>
              <select
                id="adm-class"
                value={form.className}
                onChange={(e) => setForm((p) => ({ ...p, className: e.target.value }))}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  border: '1.5px solid #64748b',
                  borderRadius: 4,
                  fontSize: 13,
                  fontWeight: 600,
                  background: '#fafaf7',
                }}
              >
                {CLASSES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="omr-field">
              <label htmlFor="adm-subject">Subject Name</label>
              <input
                id="adm-subject"
                type="text"
                value={form.subjectName}
                onChange={(e) => setForm((p) => ({ ...p, subjectName: e.target.value }))}
                placeholder="e.g., Physics"
                required
              />
            </div>

            <div className="omr-field">
              <label htmlFor="adm-correct">Correct Option</label>
              <select
                id="adm-correct"
                value={form.correctIndex}
                onChange={(e) => setForm((p) => ({ ...p, correctIndex: Number(e.target.value) }))}
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  border: '1.5px solid #64748b',
                  borderRadius: 4,
                  fontSize: 13,
                  fontWeight: 600,
                  background: '#fafaf7',
                }}
              >
                {LABELS.map((lbl, i) => (
                  <option key={lbl} value={i}>Option ({lbl})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="omr-field">
            <label htmlFor="adm-qtext">Question Statement</label>
            <textarea
              id="adm-qtext"
              rows={2}
              dir={hasUrdu(form.questionText) ? 'rtl' : 'ltr'}
              value={form.questionText}
              onChange={(e) => setForm((p) => ({ ...p, questionText: e.target.value }))}
              placeholder="Enter the MCQ statement…"
              style={{
                width: '100%',
                padding: '8px 10px',
                border: '1.5px solid #64748b',
                borderRadius: 4,
                fontSize: 13,
                background: '#fafaf7',
                fontFamily: 'inherit',
              }}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {LABELS.map((lbl, idx) => (
              <div className="omr-field" key={lbl}>
                <label htmlFor={`adm-opt-${lbl}`}>Option ({lbl})</label>
                <input
                  id={`adm-opt-${lbl}`}
                  type="text"
                  dir={hasUrdu(form.options[idx]) ? 'rtl' : 'ltr'}
                  value={form.options[idx]}
                  onChange={(e) => updateOption(idx, e.target.value)}
                  placeholder={`Option ${lbl}`}
                  required
                />
              </div>
            ))}
          </div>

          <div className="omr-field">
            <label htmlFor="adm-exp">Explanation (optional)</label>
            <input
              id="adm-exp"
              type="text"
              value={form.explanation}
              onChange={(e) => setForm((p) => ({ ...p, explanation: e.target.value }))}
              placeholder="Short note explaining the correct answer"
            />
          </div>

          <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
            <button type="submit" className="ep-btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Update Question' : 'Add MCQ'}
            </button>
            {editingId && (
              <button type="button" className="ep-btn-ghost" onClick={cancelEdit}>
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Filter Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div className="ep-section-label" style={{ margin: 0 }}>Question Bank</div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <select
            value={filterClass}
            onChange={(e) => setFilterClass(e.target.value)}
            style={{ padding: '7px 10px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontWeight: 600, fontSize: 13 }}
          >
            {CLASSES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            style={{ padding: '7px 10px', borderRadius: 8, border: '1.5px solid #cbd5e1', fontWeight: 600, fontSize: 13 }}
          >
            {subjects.length === 0 && <option value="">No subjects</option>}
            {subjects.map((s) => {
              const name = s.subjectName || s.subject;
              return <option key={name} value={name}>{name}</option>;
            })}
          </select>
        </div>
      </div>

      {/* Question List */}
      {loading ? (
        <p style={{ fontSize: 13, color: '#64748b' }}>Loading questions…</p>
      ) : questions.length === 0 ? (
        <div className="ep-review-card" style={{ color: '#64748b', fontSize: 13 }}>
          No questions found for {filterClass} — {filterSubject || 'this subject'}.
        </div>
      ) : (
        questions.map((q, idx) => (
          <article key={q._id || idx} className="ep-review-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 6 }}>
              <strong
                dir={hasUrdu(q.questionText) ? 'rtl' : 'ltr'}
                style={{ color: '#0f172a', fontSize: 14, flex: 1 }}
                dangerouslySetInnerHTML={{ __html: `Q${idx + 1}. ${q.questionText}` }}
              />
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="ep-btn-ghost"
                  style={{ padding: '5px 10px', fontSize: 11.5 }}
                  onClick={() => startEdit(q)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="ep-btn-ghost"
                  style={{ padding: '5px 10px', fontSize: 11.5, color: '#dc2626', borderColor: '#fecaca' }}
                  onClick={() => handleDelete(q._id)}
                >
                  Delete
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 12, color: '#334155', marginBottom: 4 }}>
              {(q.options || []).map((opt, optIdx) => (
                <span
                  key={optIdx}
                  className="ep-pill"
                  style={
                    optIdx === q.correctIndex
                      ? { background: '#dcfce7', color: '#166534', fontWeight: 700 }
                      : undefined
                  }
                >
                  ({LABELS[optIdx]}) {opt}
                </span>
              ))}
            </div>

            {q.explanation && (
              <p style={{ fontSize: 11.5, color: '#64748b', fontStyle: 'italic' }}>
                Explanation: {q.explanation}
              </p>
            )}
          </article>
        ))
      )}
    </section>
  );
}