const hasUrdu = (text) => /[\u0600-\u06FF]/.test(text || '');

export default function ResultReview({ result, onRestart }) {
  const { score, total, className, subjectName, autoSubmitted, review = [] } = result;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;

  return (
    <section aria-label="Exam Result Review">
      <div className="ep-score-banner">
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, color: '#bfdbfe' }}>
          {className} — {subjectName} Objective Paper
        </div>
        <div className="ep-score-big">
          {score} / {total}
        </div>
        <div style={{ fontSize: 15, fontWeight: 600, color: '#e0f2fe' }}>
          Percentage: {pct}% {pct >= 40 ? '• Passed' : '• Keep Practising'}
        </div>
        {autoSubmitted && (
          <div style={{ marginTop: 10, display: 'inline-block', background: '#fef2f2', color: '#dc2626', padding: '5px 12px', borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
            Auto-submitted when the timer reached 00:00
          </div>
        )}
      </div>

      <div className="ep-section-label">Detailed Answer Key &amp; Explanations</div>

      {review.map((item, idx) => {
        const isCorrect = item.isCorrect;
        const chosenText =
          item.chosenIndex !== null && item.chosenIndex !== undefined
            ? item.options[item.chosenIndex]
            : 'Blank (Unfilled)';
        const correctText = item.options[item.correctIndex];
        const isRtl = hasUrdu(item.questionText);

        return (
          <article
            key={item.questionId || idx}
            className={`ep-review-card ${isCorrect ? 'correct' : 'wrong'}`}
          >
            <p
              dir={isRtl ? 'rtl' : 'ltr'}
              style={{ fontWeight: 700, marginBottom: 6, color: '#0f172a' }}
              dangerouslySetInnerHTML={{
                __html: `Q${idx + 1}. ${item.questionText}`,
              }}
            />
            <p style={{ fontSize: 13, marginBottom: 4 }}>
              <strong>Your Bubble:</strong>{' '}
              <span style={{ color: isCorrect ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
                {chosenText} {isCorrect ? '✅' : '❌'}
              </span>
            </p>
            <p style={{ fontSize: 13, color: '#15803d', fontWeight: 700 }}>
              Correct Answer: {correctText}
            </p>
            {item.explanation && (
              <p style={{ fontSize: 12, color: '#475569', marginTop: 6, fontStyle: 'italic' }}>
                Explanation: {item.explanation}
              </p>
            )}
          </article>
        );
      })}

      <div style={{ marginTop: 20, textAlign: 'center' }}>
        <button type="button" className="ep-btn-primary" onClick={onRestart}>
          ← Take Another Objective Paper
        </button>
      </div>
    </section>
  );
}