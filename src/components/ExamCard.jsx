import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { getSubjectBadgeStyle } from '../utils/neetHelpers';

const SUBJECT_DISPLAY_ORDER = ['Physics', 'Chemistry', 'Botany', 'Zoology'];

function ExamCard({ test }) {
  const navigate = useNavigate();

  const testId = test._id || test.id || test.testId;
  const title = test.title || test.name || 'NEET Mock Test';
  const category = test.category || 'NEET';
  const questionCount =
    test.totalQuestions ??
    test.questionCount ??
    test.questionsCount ??
    (Array.isArray(test.questions) ? test.questions.length : 180);
  const durationMinutes =
    test.durationMinutes ?? test.duration ?? test.timeLimit ?? 180;

  const subjectCounts = useMemo(() => {
    if (test.subjectCounts && typeof test.subjectCounts === 'object') {
      return test.subjectCounts;
    }
    if (Array.isArray(test.questions)) {
      const counts = { Physics: 0, Chemistry: 0, Botany: 0, Zoology: 0 };
      test.questions.forEach((q) => {
        if (q?.subject && counts[q.subject] !== undefined) {
          counts[q.subject] += 1;
        }
      });
      return counts;
    }
    return null;
  }, [test.subjectCounts, test.questions]);

  const subjects = useMemo(() => {
    const raw = Array.isArray(test.subjects)
      ? test.subjects
      : test.subject
      ? [test.subject]
      : SUBJECT_DISPLAY_ORDER;

    return [...raw].sort((a, b) => {
      const idxA = SUBJECT_DISPLAY_ORDER.indexOf(a);
      const idxB = SUBJECT_DISPLAY_ORDER.indexOf(b);
      return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
    });
  }, [test.subjects, test.subject]);

  const breakdownItems = useMemo(() => {
    if (!subjectCounts) return [];
    return SUBJECT_DISPLAY_ORDER.filter(
      (subj) => Number(subjectCounts[subj]) > 0
    ).map((subj) => `${subj} (${subjectCounts[subj]})`);
  }, [subjectCounts]);

  const startExam = (mode) => {
    navigate(`/exam/${testId}?mode=${mode}`);
  };

  const startSubjectExam = (subject) => {
    if (String(testId).startsWith('subject-')) {
      navigate(`/exam/${testId}?mode=practice`);
      return;
    }
    navigate(`/exam/${testId}__${subject.toLowerCase()}?mode=practice`);
  };

  return (
    <div className="col-12 col-md-6 col-xl-4">
      <div className="neet-card h-100 d-flex flex-column p-4">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <span className="badge bg-teal-soft fw-semibold px-2 py-1">
            {category}
          </span>
          {test.year && (
            <span className="badge bg-light text-secondary border">
              {test.year}
            </span>
          )}
        </div>

        <h2 className="h5 fw-bold text-dark mb-2">{title}</h2>

        {test.description && (
          <p className="text-muted small mb-3">{test.description}</p>
        )}

        {/* Clickable Subject Badges */}
        <div className="d-flex flex-wrap gap-1 mb-2">
          {subjects.map((subj) => {
            const count = subjectCounts?.[subj];
            return (
              <button
                key={subj}
                type="button"
                className={`badge rounded-pill fw-medium ${getSubjectBadgeStyle(
                  subj
                )}`}
                style={{ cursor: 'pointer' }}
                title={`Click to practice ${subj} questions from ${title}`}
                onClick={() => startSubjectExam(subj)}
              >
                {subj}
                {typeof count === 'number' && count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>

        {/* Dynamic Subject Breakdown Line */}
        {breakdownItems.length > 0 && (
          <p className="small text-muted mb-3">
            {breakdownItems.join(' • ')}
          </p>
        )}

        {test.chapter && test.chapter !== 'All' && (
          <p className="small text-muted mb-3">
            <strong>Chapter:</strong> {test.chapter}
          </p>
        )}

        <div className="bg-light rounded-3 p-3 mb-4 border mt-auto">
          <div className="row text-center g-2">
            <div className="col-6 border-end">
              <div className="small text-muted">Question</div>
              <div className="fw-bold text-dark fs-6">{questionCount}</div>
            </div>
            <div className="col-6">
              <div className="small text-muted">Time</div>
              <div className="fw-bold text-dark fs-6">
                {durationMinutes} minutes
              </div>
            </div>
          </div>
        </div>

        <div className="d-grid gap-2">
          <button
            type="button"
            className="btn btn-teal py-2"
            onClick={() => startExam('practice')}
          >
            Attempt Now - Practice Mode
          </button>
          <button
            type="button"
            className="btn btn-neet-green py-2"
            onClick={() => startExam('test')}
          >
            Attempt Now - Test Mode
          </button>
        </div>
      </div>
    </div>
  );
}

export default ExamCard;
