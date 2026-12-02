import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ExamCard from '../components/ExamCard';
import SubjectFilterModal from '../components/SubjectFilterModal';
import CustomTestModal from '../components/CustomTestModal';
import AttemptHistoryModal from '../components/AttemptHistoryModal';
import ToastAlert from '../components/ToastAlert';
import Footer from '../components/Footer';
import { getInProgressTest, getTests } from '../services/testService';
import { getApiErrorMessage } from '../services/api';
import {
  CATEGORY_TABS,
  SUBJECT_LIST,
  SUBJECT_CHAPTERS,
  extractTestsArray,
  formatTime,
  getSubjectBadgeStyle,
} from '../utils/neetHelpers';

const SUBJECT_WISE_CARDS = [
  {
    subject: 'Physics',
    title: 'Physics Mock Test',
    description: 'Mechanics, Electrostatics, Optics, Modern Physics & Thermodynamics',
  },
  {
    subject: 'Chemistry',
    title: 'Chemistry Mock Test',
    description: 'Physical, Organic & Inorganic NCERT high-yield questions',
  },
  {
    subject: 'Botany',
    title: 'Botany Mock Test',
    description: 'Cell Biology, Plant Physiology, Genetics & Ecology MCQs',
  },
  {
    subject: 'Zoology',
    title: 'Zoology Mock Test',
    description: 'Human Physiology, Reproduction, Animal Kingdom & Biotech',
  },
];

function DashboardPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tests, setTests] = useState([]);
  const [subjectTotals, setSubjectTotals] = useState({
    Physics: 0,
    Chemistry: 0,
    Botany: 0,
    Zoology: 0,
  });
  const [loadingTests, setLoadingTests] = useState(true);
  const [testsError, setTestsError] = useState('');

  const [inProgress, setInProgress] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [showInlinePanel, setShowInlinePanel] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const [chapterBySubject, setChapterBySubject] = useState({
    Botany: 'All',
    Chemistry: 'All',
    Physics: 'All',
    Zoology: 'All',
  });

  const activeCategory = searchParams.get('category') || 'All';
  const activeSubject = searchParams.get('subject') || 'All';
  const activeChapter = searchParams.get('chapter') || 'All';

  const subjectFilters = useMemo(
    () => ({
      subject: activeSubject,
      chapter: activeChapter,
      chapterBySubject:
        activeSubject !== 'All' && activeChapter !== 'All'
          ? { ...chapterBySubject, [activeSubject]: activeChapter }
          : chapterBySubject,
    }),
    [activeSubject, activeChapter, chapterBySubject]
  );

  const updateFilterParams = useCallback(
    ({ category, subject, chapter }) => {
      const next = new URLSearchParams();
      if (category && category !== 'All') next.set('category', category);
      if (subject && subject !== 'All') next.set('subject', subject);
      if (chapter && chapter !== 'All') next.set('chapter', chapter);
      setSearchParams(next, { replace: true });
    },
    [setSearchParams]
  );

  const [toast, setToast] = useState(null);

  const loadDashboardData = useCallback(async () => {
    const [testsResult, progressResult] = await Promise.allSettled([
      getTests({
        category: activeCategory,
        subject: subjectFilters.subject,
        chapter: subjectFilters.chapter,
      }),
      getInProgressTest(),
    ]);

    return { testsResult, progressResult };
  }, [activeCategory, subjectFilters.subject, subjectFilters.chapter]);

  const applyDashboardResults = useCallback(
    ({ testsResult, progressResult }) => {
      if (testsResult.status === 'fulfilled') {
        const resPayload = testsResult.value;
        const extracted = extractTestsArray(resPayload);
        setTests(extracted);

        if (resPayload?.subjectTotals) {
          setSubjectTotals(resPayload.subjectTotals);
        } else {
          const computed = { Physics: 0, Chemistry: 0, Botany: 0, Zoology: 0 };
          extracted.forEach((t) => {
            if (t.subjectCounts) {
              Object.keys(computed).forEach((subj) => {
                computed[subj] += Number(t.subjectCounts[subj]) || 0;
              });
            }
          });
          setSubjectTotals(computed);
        }

        setTestsError('');
      } else {
        setTestsError(
          getApiErrorMessage(
            testsResult.reason,
            'Failed to load NEET mock tests.'
          )
        );
      }

      if (progressResult.status === 'fulfilled') {
        const raw = progressResult.value;
        const attempt =
          raw?.attempt ||
          raw?.inProgress ||
          raw?.data ||
          (raw?._id || raw?.testId ? raw : null);
        if (attempt && (attempt.testId || attempt.test || attempt._id)) {
          setInProgress(attempt);
        } else {
          setInProgress(null);
        }
      } else {
        setInProgress(null);
      }

      setLoadingTests(false);
    },
    []
  );

  useEffect(() => {
    let active = true;
    loadDashboardData().then((results) => {
      if (active) {
        applyDashboardResults(results);
      }
    });
    return () => {
      active = false;
    };
  }, [loadDashboardData, applyDashboardResults]);

  const handleRetryDashboard = async () => {
    setLoadingTests(true);
    setTestsError('');
    const results = await loadDashboardData();
    applyDashboardResults(results);
  };

  const filteredTests = useMemo(() => {
    return tests.filter((test) => {
      if (activeCategory !== 'All') {
        const cat = String(test.category || '').toLowerCase();
        if (cat && cat !== activeCategory.toLowerCase()) {
          return false;
        }
      }

      if (subjectFilters.subject !== 'All') {
        const subjects = Array.isArray(test.subjects)
          ? test.subjects.map((s) => s.toLowerCase())
          : test.subject
          ? [String(test.subject).toLowerCase()]
          : [];
        if (
          subjects.length > 0 &&
          !subjects.includes(subjectFilters.subject.toLowerCase())
        ) {
          return false;
        }
      }

      if (subjectFilters.chapter !== 'All') {
        const chapterMatch = String(test.chapter || '').toLowerCase();
        const titleMatch = String(test.title || '').toLowerCase();
        const needle = subjectFilters.chapter.toLowerCase();
        if (!chapterMatch.includes(needle) && !titleMatch.includes(needle)) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const title = String(test.title || test.name || '').toLowerCase();
        const desc = String(test.description || '').toLowerCase();
        if (!title.includes(q) && !desc.includes(q)) return false;
      }

      return true;
    });
  }, [tests, activeCategory, subjectFilters, searchQuery]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (subjectFilters.subject !== 'All') count += 1;
    if (subjectFilters.chapter !== 'All') count += 1;
    return count;
  }, [subjectFilters]);

  const handleResumeTest = () => {
    if (!inProgress) return;
    const attemptId = inProgress._id || inProgress.id || inProgress.attemptId;
    const testId =
      inProgress.testId?._id ||
      inProgress.testId ||
      inProgress.test?._id ||
      inProgress.test?.id;
    const mode = inProgress.mode || 'test';

    if (!testId) {
      setToast({
        type: 'error',
        message: 'Could not determine test ID for the saved attempt.',
      });
      return;
    }

    navigate(`/exam/${testId}?mode=${mode}&attemptId=${attemptId || ''}`, {
      state: { resumeAttempt: inProgress },
    });
  };

  const handleInlineChapterChange = (subject, chapter) => {
    setChapterBySubject((prev) => ({
      ...prev,
      [subject]: chapter,
    }));
    const nextSubject =
      chapter !== 'All'
        ? subject
        : activeSubject === subject
        ? 'All'
        : activeSubject;
    updateFilterParams({
      category: activeCategory,
      subject: nextSubject,
      chapter,
    });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setChapterBySubject({
      Botany: 'All',
      Chemistry: 'All',
      Physics: 'All',
      Zoology: 'All',
    });
    setSearchParams({}, { replace: true });
  };

  const resumeTitle =
    inProgress?.testTitle ||
    inProgress?.test?.title ||
    inProgress?.testId?.title ||
    'Saved NEET Mock Test';
  const resumeAnsweredCount = Array.isArray(inProgress?.answers)
    ? inProgress.answers.filter((a) => a && a.selectedOption).length
    : inProgress?.answers && typeof inProgress.answers === 'object'
    ? Object.values(inProgress.answers).filter(Boolean).length
    : 0;

  return (
    <div className="min-vh-100 d-flex flex-column">
      <Navbar onOpenHistory={() => setShowHistoryModal(true)} />

      <main className="container py-4 flex-grow-1">
        {/* Resume Unsubmitted Test Banner */}
        {inProgress && (
          <div
            className="alert border-0 shadow-sm rounded-4 p-3 p-md-4 mb-4 d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-3"
            style={{
              backgroundColor: '#fff8e6',
              borderLeft: '5px solid #f59e0b',
            }}
            role="alert"
          >
            <div className="min-w-0">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                <span className="badge text-bg-warning">Unsubmitted Test Found</span>
                <span className="badge bg-white text-dark border">
                  {inProgress.mode === 'practice' ? 'Practice Mode' : 'Test Mode'}
                </span>
              </div>
              <h2 className="h5 fw-bold text-dark mb-1 text-break">{resumeTitle}</h2>
              <p className="mb-0 small text-secondary">
                Saved Answers: <strong>{resumeAnsweredCount}</strong>
                {inProgress.timeLeft !== undefined && (
                  <>
                    {' '}
                    &bull; Remaining Time:{' '}
                    <strong>{formatTime(inProgress.timeLeft)}</strong>
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-warning fw-semibold px-4 py-2 text-dark flex-shrink-0 w-100 w-md-auto"
              onClick={handleResumeTest}
            >
              Resume Test
            </button>
          </div>
        )}

        {/* Header & Top Action Controls */}
        <div className="bg-white border rounded-4 p-3 p-md-4 mb-4 shadow-sm">
          <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
            <div>
              <h1 className="h4 fw-bold text-dark mb-1">
                NEET Mock Test Series &amp; Exam Papers
              </h1>
              <p className="text-muted small mb-0">
                Choose Practice Mode for instant explanations or Test Mode for real exam simulation
              </p>
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-outline-teal"
                onClick={() => setShowInlinePanel((prev) => !prev)}
              >
                {showInlinePanel ? 'Hide Subject Panel' : 'Subject & Chapter Panel'}
              </button>
              <button
                type="button"
                className="btn btn-outline-secondary position-relative"
                onClick={() => setShowFilterModal(true)}
              >
                Filter Modal
                {activeFilterCount > 0 && (
                  <span className="badge rounded-pill bg-teal ms-2">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                className="btn btn-teal"
                onClick={() => setShowCustomModal(true)}
              >
                + Create Custom Test
              </button>
            </div>
          </div>

          {/* Category Pills & Search */}
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
            <div className="d-flex flex-wrap gap-2">
              {CATEGORY_TABS.map((category) => (
                <button
                  key={category}
                  type="button"
                  className={`category-pill ${
                    activeCategory === category ? 'active' : ''
                  }`}
                  onClick={() =>
                    updateFilterParams({
                      category,
                      subject: activeSubject,
                      chapter: activeChapter,
                    })
                  }
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="w-100 w-md-auto" style={{ minWidth: '220px' }}>
              <input
                type="search"
                className="form-control form-control-sm"
                placeholder="Search exam papers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Collapsible Inline Subject & Chapter Filter Panel */}
          {showInlinePanel && (
            <div className="border-top mt-3 pt-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-semibold small text-dark">
                  Quick Subject &amp; Chapter Filter
                </span>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-link btn-sm text-danger p-0 text-decoration-none"
                    onClick={handleResetFilters}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
              <div className="row g-3">
                {SUBJECT_LIST.map((subject) => (
                  <div key={subject} className="col-12 col-sm-6 col-lg-3">
                    <label
                      htmlFor={`inline-${subject}`}
                      className="form-label small fw-semibold mb-1"
                    >
                      {subject}
                    </label>
                    <select
                      id={`inline-${subject}`}
                      className="form-select form-select-sm"
                      value={subjectFilters.chapterBySubject[subject] || 'All'}
                      onChange={(e) =>
                        handleInlineChapterChange(subject, e.target.value)
                      }
                    >
                      {SUBJECT_CHAPTERS[subject].map((chap) => (
                        <option key={chap} value={chap}>
                          {chap}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Active Filter Summary */}
        {(activeCategory !== 'All' ||
          subjectFilters.subject !== 'All' ||
          subjectFilters.chapter !== 'All') && (
          <div className="d-flex align-items-center flex-wrap gap-2 mb-3">
            <span className="small text-muted">Active Filters:</span>
            {activeCategory !== 'All' && (
              <span className="badge bg-teal-soft px-3 py-2">
                Category: {activeCategory}
              </span>
            )}
            {subjectFilters.subject !== 'All' && (
              <span className="badge bg-teal-soft px-3 py-2">
                Subject: {subjectFilters.subject}
              </span>
            )}
            {subjectFilters.chapter !== 'All' && (
              <span className="badge bg-teal-soft px-3 py-2">
                Chapter: {subjectFilters.chapter}
              </span>
            )}
            <button
              type="button"
              className="btn btn-sm btn-link text-decoration-none"
              onClick={handleResetFilters}
            >
              Reset All
            </button>
          </div>
        )}

        {/* Loading / Error / Exam Cards Grid */}
        {loadingTests ? (
          <div className="text-center py-5">
            <div className="spinner-border text-teal" role="status" />
            <p className="text-muted mt-2 mb-0">Loading mock test papers...</p>
          </div>
        ) : testsError ? (
          <div className="alert alert-danger d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 rounded-4 p-4">
            <div>
              <h5 className="alert-heading h6 fw-bold mb-1">
                Unable to load mock tests
              </h5>
              <p className="mb-0 small">{testsError}</p>
            </div>
            <button
              type="button"
              className="btn btn-outline-danger btn-sm flex-shrink-0"
              onClick={handleRetryDashboard}
            >
              Retry
            </button>
          </div>
        ) : filteredTests.length === 0 ? (
          <div className="bg-white border rounded-4 text-center py-5 px-3">
            <h3 className="h5 fw-bold text-dark mb-2">
              No exam papers match your filters
            </h3>
            <p className="text-muted small mb-3">
              Try resetting your category, subject, or chapter filter, or create a custom test.
            </p>
            <div className="d-flex justify-content-center gap-2">
              <button
                type="button"
                className="btn btn-outline-teal"
                onClick={handleResetFilters}
              >
                Reset Filters
              </button>
              <button
                type="button"
                className="btn btn-teal"
                onClick={() => setShowCustomModal(true)}
              >
                Create Custom Test
              </button>
            </div>
          </div>
        ) : (
          <div className="row g-4">
            {filteredTests.map((test) => (
              <ExamCard key={test._id || test.id || test.title} test={test} />
            ))}
          </div>
        )}

        {/* Dedicated Subject-Wise Practice & Mock Tests Section */}
        <section className="mt-5">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 mb-3">
            <div>
              <h2 className="h4 fw-bold text-dark mb-1">
                Subject-Wise Practice &amp; Mock Tests
              </h2>
              <p className="text-muted small mb-0">
                Focus on a single NEET subject in Practice Mode or Test Mode
              </p>
            </div>
          </div>

          <div className="row g-4">
            {SUBJECT_WISE_CARDS.map((card) => {
              const qCount = subjectTotals[card.subject] || 0;
              const estMinutes =
                qCount >= 45 ? qCount : Math.max(15, qCount * 2);
              const subjectTestId = `subject-${card.subject.toLowerCase()}`;

              return (
                <div key={card.subject} className="col-12 col-sm-6 col-xl-3">
                  <div className="neet-card h-100 d-flex flex-column p-4">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span
                        className={`badge rounded-pill fw-semibold ${getSubjectBadgeStyle(
                          card.subject
                        )}`}
                      >
                        {card.subject}
                      </span>
                      <span className="badge bg-light text-secondary border">
                        Subject Test
                      </span>
                    </div>

                    <h3 className="h5 fw-bold text-dark mb-2">{card.title}</h3>
                    <p className="text-muted small mb-3">{card.description}</p>

                    <div className="bg-light rounded-3 p-3 mb-4 border mt-auto">
                      <div className="row text-center g-2">
                        <div className="col-6 border-end">
                          <div className="small text-muted">Question</div>
                          <div className="fw-bold text-dark fs-6">
                            {qCount}
                          </div>
                        </div>
                        <div className="col-6">
                          <div className="small text-muted">Time</div>
                          <div className="fw-bold text-dark fs-6">
                            {estMinutes} min
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="d-grid gap-2">
                      <button
                        type="button"
                        className="btn btn-teal py-2"
                        disabled={qCount === 0}
                        onClick={() =>
                          navigate(`/exam/${subjectTestId}?mode=practice`)
                        }
                      >
                        Attempt Now - Practice Mode
                      </button>
                      <button
                        type="button"
                        className="btn btn-neet-green py-2"
                        disabled={qCount === 0}
                        onClick={() =>
                          navigate(`/exam/${subjectTestId}?mode=test`)
                        }
                      >
                        Attempt Now - Test Mode
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {showFilterModal && (
        <SubjectFilterModal
          initialFilters={subjectFilters}
          onApply={(next) => {
            if (next.chapterBySubject) {
              setChapterBySubject(next.chapterBySubject);
            }
            updateFilterParams({
              category: activeCategory,
              subject: next.subject,
              chapter: next.chapter,
            });
          }}
          onReset={handleResetFilters}
          onClose={() => setShowFilterModal(false)}
        />
      )}

      <CustomTestModal
        show={showCustomModal}
        onClose={() => setShowCustomModal(false)}
        onCreated={() =>
          setToast({ type: 'success', message: 'Custom test created!' })
        }
        onError={(msg) => setToast({ type: 'error', message: msg })}
      />

      <AttemptHistoryModal
        show={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
      />

      <ToastAlert toast={toast} onClose={() => setToast(null)} />

      <Footer />
    </div>
  );
}

export default DashboardPage;
