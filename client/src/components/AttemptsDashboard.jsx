import { useState } from 'react';
import { api } from '../api/client.js';
export default function AttemptsDashboard({ attempts, loading, onUpdateNote, onDelete }) {
  const [editingId, setEditingId] = useState(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingId, setSavingId] = useState(null);

  function startEdit(att) {
    setEditingId(att._id);
    setNoteDraft(att.note || '');
  }

  async function saveEdit(id) {
    setSavingId(id);
    try {
      await onUpdateNote(id, noteDraft);
      setEditingId(null);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section style={{ marginTop: 32 }}>
      <div className="ep-section-label">My Past Attempts</div>

      {loading && <p style={{ fontSize: 13, color: '#64748b' }}>Loading attempt history…</p>}

      {!loading && attempts.length === 0 && (
        <div style={{ background: '#fff', border: '1px dashed #cbd5e1', borderRadius: 10, padding: 18, color: '#64748b', fontSize: 13 }}>
          No attempts yet. Choose a class and subject above to attempt your first OMR paper.
        </div>
      )}

      {!loading &&
        attempts.map((att) => {
          const isEditing = editingId === att._id;
          const dateStr = new Date(att.createdAt || att.submittedAt).toLocaleString();
          return (
            <div key={att._id} className="ep-review-card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <strong style={{ color: '#0f294a', fontSize: 14 }}>
                  {att.className} — {att.subjectName}
                </strong>
                <span className="ep-pill" style={{ fontWeight: 800, color: '#1d4ed8' }}>
                  Score: {att.score} / {att.total}
                </span>
              </div>
              <span style={{ fontSize: 11.5, color: '#64748b' }}>{dateStr}</span>

              {isEditing ? (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                  <input
                    type="text"
                    maxLength={250}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Add a study note…"
                    style={{ flex: 1, minWidth: 180, padding: '7px 10px', border: '1.5px solid #cbd5e1', borderRadius: 6, fontSize: 12.5 }}
                  />
                  <button type="button" className="ep-btn-primary" style={{ padding: '7px 14px', fontSize: 12 }} disabled={savingId === att._id} onClick={() => saveEdit(att._id)}>
                    {savingId === att._id ? 'Saving…' : 'Save'}
                  </button>
                  <button type="button" className="ep-btn-ghost" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => setEditingId(null)}>
                    Cancel
                  </button>
                </div>
              ) : (
                <p style={{ fontSize: 12.5, color: '#334155' }}>
                  <strong>Note:</strong> {att.note || <em>None</em>}
                </p>
              )}

              {!isEditing && (
                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                  <button type="button" className="ep-btn-ghost" style={{ padding: '5px 10px', fontSize: 11.5 }} onClick={() => startEdit(att)}>
                    Edit Note
                  </button>
                  <button type="button" className="ep-btn-ghost" style={{ padding: '5px 10px', fontSize: 11.5, color: '#dc2626', borderColor: '#fecaca' }} onClick={() => onDelete(att._id)}>
                    Delete
                  </button>
                </div>
              )}
            </div>
          );
        })}
    </section>
  );
}