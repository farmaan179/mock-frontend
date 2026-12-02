function QuestionPalette({
  questions,
  currentIndex,
  answers,
  visitedIds,
  markedIds,
  subjectFilter = 'All',
  onJumpTo,
}) {
  const getQuestionStatus = (question, idx) => {
    const qId = question._id || question.id || String(idx);
    const isAnswered = Boolean(answers[qId]);
    const isMarked = markedIds.includes(qId);
    const isVisited = visitedIds.includes(qId);

    if (isMarked) return 'marked';
    if (isAnswered) return 'answered';
    if (isVisited) return 'not-answered';
    return 'not-visited';
  };

  const counts = questions.reduce(
    (acc, q, idx) => {
      const status = getQuestionStatus(q, idx);
      acc[status] += 1;
      return acc;
    },
    { answered: 0, 'not-answered': 0, marked: 0, 'not-visited': 0 }
  );

  const visibleEntries = questions
    .map((question, idx) => ({ question, idx }))
    .filter(
      ({ question }) =>
        subjectFilter === 'All' ||
        String(question.subject || '').toLowerCase() ===
          subjectFilter.toLowerCase()
    );

  return (
    <div className="bg-white border rounded-4 p-3 p-md-4 shadow-sm">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h6 fw-bold text-dark mb-0">Question Palette</h2>
        {subjectFilter !== 'All' && (
          <span className="badge bg-teal-soft">{subjectFilter}</span>
        )}
      </div>

      {/* Status Legend */}
      <div className="row g-2 small mb-3 pb-3 border-bottom">
        <div className="col-6 d-flex align-items-center gap-2">
          <span className="palette-legend-dot palette-answered" />
          <span>Answered ({counts.answered})</span>
        </div>
        <div className="col-6 d-flex align-items-center gap-2">
          <span className="palette-legend-dot palette-not-answered" />
          <span>Not Answered ({counts['not-answered']})</span>
        </div>
        <div className="col-6 d-flex align-items-center gap-2">
          <span className="palette-legend-dot palette-marked" />
          <span>Marked ({counts.marked})</span>
        </div>
        <div className="col-6 d-flex align-items-center gap-2">
          <span className="palette-legend-dot palette-not-visited" />
          <span>Not Visited ({counts['not-visited']})</span>
        </div>
      </div>

      {/* Numbered Grid */}
      {visibleEntries.length === 0 ? (
        <p className="small text-muted mb-0">
          No questions in {subjectFilter} for this test.
        </p>
      ) : (
        <div className="palette-grid">
          {visibleEntries.map(({ question, idx }) => {
            const qId = question._id || question.id || String(idx);
            const status = getQuestionStatus(question, idx);
            const statusClass = `palette-${status}`;
            const isCurrent = idx === currentIndex ? 'current-question' : '';

            return (
              <button
                key={qId}
                type="button"
                className={`palette-btn ${statusClass} ${isCurrent}`}
                onClick={() => onJumpTo(idx)}
                title={`Question ${idx + 1} (${question.subject || 'General'})`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default QuestionPalette;
