import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import QuestionPalette from '../components/QuestionPalette';
import ConfirmSubmitModal from '../components/ConfirmSubmitModal';
import ToastAlert from '../components/ToastAlert';
import {
  getInProgressTest,
  getTestById,
  saveTestProgress,
  saveTestProgressKeepalive,
  submitTestAttempt,
} from '../services/testService';
import { getApiErrorMessage } from '../services/api';
import {
  formatTime,
  getSubjectBadgeStyle,
  normalizeAnswerKey,
  normalizeOptions,
} from '../utils/neetHelpers';

const sanitizeQuestionsForMode = (qList, mode) => {
  if (mode === 'practice') return qList;
  return qList.map((q) => {
    const rest = { ...q };
    delete rest.correctOption;
    delete rest.correctAnswer;
    delete rest.correctIndex;
    delete rest.answer;
    delete rest.explanation;
    delete rest.reason;
    delete rest.solution;
    return rest;
  });
};

const parseSavedAnswersMap = (rawAnswers) => {
  const map = {};
  if (!rawAnswers) return map;

  if (Array.isArray(rawAnswers)) {
    rawAnswers.forEach((item) => {
      if (item && item.questionId && item.selectedOption) {
        map[String(item.questionId)] = normalizeAnswerKey(item.selectedOption);
      }
    });
    return map;
  }

  if (typeof rawAnswers === 'object') {
    Object.entries(rawAnswers).forEach(([qId, opt]) => {
      if (opt) {
        map[String(qId)] = normalizeAnswerKey(opt);
      }
    });
  }

  return map;
};

function ExamPage() {
  const { testId } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const mode = searchParams.get('mode') === 'practice' ? 'practice' : 'test';
  const queryAttemptId = searchParams.get('attemptId');
  const subjectParam = searchParams.get('subject') || '';
  const effectiveTestId =
    subjectParam &&
    subjectParam !== 'All' &&
    !testId.startsWith('subject-') &&
    !testId.includes('__')
      ? `${testId}__${subjectParam.toLowerCase()}`
      : testId;

  const [testData, setTestData] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [attemptId, setAttemptId] = useState(queryAttemptId || null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeSubjectTab, setActiveSubjectTab] = useState('All');

  const [answers, setAnswers] = useState({});
  const [visitedIds, setVisitedIds] = useState([]);
  const [markedIds, setMarkedIds] = useState([]);
  const [timeLeft, setTimeLeft] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saveStatus, setSaveStatus] = useState('idle'); // idle | saving | saved | error
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [toast, setToast] = useState(null);

  const isPracticeMode = mode === 'practice';

  const answersRef = useRef(answers);
  const markedIdsRef = useRef(markedIds);
  const timeLeftRef = useRef(timeLeft);
  const attemptIdRef = useRef(attemptId);
  const currentIndexRef = useRef(currentIndex);
  const testTitleRef = useRef('NEET Mock Test');
  const submittingRef = useRef(false);
  const hasLoadedRef = useRef(false);
  const saveTimerRef = useRef(null);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    markedIdsRef.current = markedIds;
  }, [markedIds]);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  useEffect(() => {
    attemptIdRef.current = attemptId;
  }, [attemptId]);

  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  useEffect(() => {
    testTitleRef.current =
      testData?.title || testData?.name || 'NEET Mock Test';
  }, [testData]);

  const buildProgressPayload = useCallback(
    (overrides = {}) => ({
      attemptId: attemptIdRef.current,
      testId: effectiveTestId,
      testTitle: testTitleRef.current,
      mode,
      answers: answersRef.current,
      markedForReview: markedIdsRef.current,
      timeLeft: timeLeftRef.current ?? 0,
      currentQuestionIndex: currentIndexRef.current ?? 0,
      ...overrides,
    }),
    [effectiveTestId, mode]
  );

  // Background auto-save progress to MongoDB
  const syncProgressToServer = useCallback(
    async (overrides = {}) => {
      if (submittingRef.current) return;
      setSaveStatus('saving');
      try {
        const res = await saveTestProgress(buildProgressPayload(overrides));

        const returnedAttemptId =
          res?.attemptId || res?.attempt?._id || res?._id || res?.data?.attemptId;
        if (returnedAttemptId && !attemptIdRef.current) {
          attemptIdRef.current = returnedAttemptId;
          setAttemptId(returnedAttemptId);
        }

        setSaveStatus('saved');
      } catch (err) {
        setSaveStatus('error');
        setToast({
          type: 'error',
          message: getApiErrorMessage(
            err,
            'Could not auto-save progress to server.'
          ),
        });
      }
    },
    [buildProgressPayload]
  );

  const scheduleAutoSave = useCallback(
    (delayMs = 200, overrides = {}) => {
      if (submittingRef.current) return;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        syncProgressToServer(overrides);
      }, delayMs);
    },
    [syncProgressToServer]
  );

  // Load test details & restore any unsubmitted progress
  useEffect(() => {
    let active = true;

    const loadExam = async () => {
      setLoading(true);
      setError('');
      hasLoadedRef.current = false;

      try {
        const testRes = await getTestById(testId, mode, subjectParam);
        const rawTest = testRes?.test || testRes?.data || testRes;
        const rawQuestions = Array.isArray(rawTest?.questions)
          ? rawTest.questions
          : Array.isArray(testRes?.questions)
          ? testRes.questions
          : [];
        const qList = sanitizeQuestionsForMode(rawQuestions, mode);

        if (!active) return;

        setTestData(rawTest);
        testTitleRef.current = rawTest?.title || rawTest?.name || 'NEET Mock Test';
        setQuestions(qList);

        let restoredAttempt =
          location.state?.resumeAttempt || testRes?.attempt || null;

        if (!restoredAttempt) {
          try {
            const progressRes = await getInProgressTest();
            const candidate =
              progressRes?.attempt ||
              progressRes?.inProgress ||
              progressRes?.data ||
              progressRes;
            const candidateTestId =
              candidate?.testId?._id ||
              candidate?.testId ||
              candidate?.test?._id ||
              candidate?.test?.id;

            if (
              candidate &&
              String(candidateTestId) === String(effectiveTestId) &&
              (!candidate.mode || candidate.mode === mode)
            ) {
              restoredAttempt = candidate;
            }
          } catch {
            // No active in-progress test — start fresh
          }
        }

        if (!active) return;

        const defaultSeconds =
          Number(
            rawTest?.durationMinutes ?? rawTest?.duration ?? rawTest?.timeLimit ?? 180
          ) * 60;

        let initialIndex = 0;
        let initialAnswersMap = {};
        let initialMarkedList = [];
        let resolvedAttemptId =
          testRes?.attemptId || rawTest?.attemptId || queryAttemptId || null;
        let resolvedTimeLeft = Math.max(1, defaultSeconds);

        if (restoredAttempt) {
          resolvedAttemptId =
            restoredAttempt._id ||
            restoredAttempt.id ||
            restoredAttempt.attemptId ||
            resolvedAttemptId;

          if (restoredAttempt.status === 'submitted' && resolvedAttemptId) {
            navigate(`/result/${resolvedAttemptId}`, { replace: true });
            return;
          }

          initialAnswersMap = parseSavedAnswersMap(restoredAttempt.answers);
          if (Array.isArray(restoredAttempt.markedForReview)) {
            initialMarkedList = restoredAttempt.markedForReview.map(String);
          }
          if (
            restoredAttempt.timeLeft !== undefined &&
            restoredAttempt.timeLeft !== null
          ) {
            resolvedTimeLeft = Math.max(1, Number(restoredAttempt.timeLeft));
          }
          if (
            typeof restoredAttempt.currentQuestionIndex === 'number' &&
            qList.length > 0
          ) {
            initialIndex = Math.min(
              Math.max(0, restoredAttempt.currentQuestionIndex),
              qList.length - 1
            );
          }

          if (Object.keys(initialAnswersMap).length > 0) {
            setToast({
              type: 'success',
              message: 'Restored your previous saved progress.',
            });
          }
        }

        attemptIdRef.current = resolvedAttemptId;
        answersRef.current = initialAnswersMap;
        markedIdsRef.current = initialMarkedList;
        currentIndexRef.current = initialIndex;
        timeLeftRef.current = resolvedTimeLeft;

        setAttemptId(resolvedAttemptId);
        setAnswers(initialAnswersMap);
        setMarkedIds(initialMarkedList);
        setCurrentIndex(initialIndex);
        setTimeLeft(resolvedTimeLeft);

        if (qList.length > 0) {
          const initialVisited = new Set();
          const currentQ = qList[initialIndex];
          initialVisited.add(currentQ._id || currentQ.id || String(initialIndex));
          Object.keys(initialAnswersMap).forEach((qId) => initialVisited.add(qId));
          setVisitedIds(Array.from(initialVisited));
        }

        hasLoadedRef.current = true;

        // Guarantee an in-progress TestAttempt exists in MongoDB immediately on exam start
        if (!resolvedAttemptId && qList.length > 0) {
          saveTestProgress({
            attemptId: null,
            testId: effectiveTestId,
            testTitle: testTitleRef.current,
            mode,
            answers: initialAnswersMap,
            markedForReview: initialMarkedList,
            timeLeft: resolvedTimeLeft,
            currentQuestionIndex: initialIndex,
          })
            .then((res) => {
              const newId =
                res?.attemptId || res?.attempt?._id || res?._id || res?.data?.attemptId;
              if (active && newId && !attemptIdRef.current) {
                attemptIdRef.current = newId;
                setAttemptId(newId);
              }
            })
            .catch(() => {});
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load exam questions.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadExam();
    return () => {
      active = false;
    };
  }, [testId, effectiveTestId, subjectParam, mode, queryAttemptId, location.state, navigate]);

  // Flush progress via keepalive on tab close / hide / route unmount
  useEffect(() => {
    const flushKeepalive = () => {
      if (!hasLoadedRef.current || submittingRef.current) return;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      saveTestProgressKeepalive(buildProgressPayload());
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushKeepalive();
      }
    };

    window.addEventListener('beforeunload', flushKeepalive);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', flushKeepalive);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      flushKeepalive();
    };
  }, [buildProgressPayload]);

  const goToQuestion = useCallback(
    (nextIndex) => {
      if (nextIndex < 0 || nextIndex >= questions.length) return;
      currentIndexRef.current = nextIndex;
      setCurrentIndex(nextIndex);
      const target = questions[nextIndex];
      const qId = target?._id || target?.id || String(nextIndex);
      setVisitedIds((prev) => (prev.includes(qId) ? prev : [...prev, qId]));
      scheduleAutoSave(200, { currentQuestionIndex: nextIndex });
    },
    [questions, scheduleAutoSave]
  );

  // Submit exam (manual or auto on 00:00:00)
  const handleSubmitExam = useCallback(
    async (isAutoSubmit = false) => {
      if (submittingRef.current) return;
      submittingRef.current = true;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      setSubmitting(true);

      try {
        const res = await submitTestAttempt(buildProgressPayload());

        const finalAttemptId =
          res?.attemptId ||
          res?.attempt?._id ||
          res?.result?._id ||
          res?.data?.attemptId ||
          res?._id ||
          attemptIdRef.current;

        if (isAutoSubmit) {
          setToast({
            type: 'warning',
            message: 'Time is up! Your test was automatically submitted.',
          });
        }

        if (finalAttemptId) {
          navigate(`/result/${finalAttemptId}`, { replace: true });
        } else {
          navigate('/dashboard', { replace: true });
        }
      } catch (err) {
        submittingRef.current = false;
        setSubmitting(false);
        setShowSubmitModal(false);
        setToast({
          type: 'error',
          message: getApiErrorMessage(err, 'Failed to submit test. Please try again.'),
        });
      }
    },
    [buildProgressPayload, navigate]
  );

  // Countdown timer tick + periodic auto-save
  useEffect(() => {
    if (loading || error || timeLeft === null || timeLeft <= 0 || submitting) {
      return undefined;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev === null) return prev;
        if (prev <= 1) {
          clearInterval(timer);
          timeLeftRef.current = 0;
          setTimeout(() => handleSubmitExam(true), 0);
          return 0;
        }
        const nextTime = prev - 1;
        timeLeftRef.current = nextTime;
        if (nextTime % 5 === 0) {
          scheduleAutoSave(250, { timeLeft: nextTime });
        }
        return nextTime;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [loading, error, timeLeft, submitting, handleSubmitExam, scheduleAutoSave]);

  const currentQuestion = questions[currentIndex];
  const currentQId = currentQuestion
    ? currentQuestion._id || currentQuestion.id || String(currentIndex)
    : '';
  const currentOptions = useMemo(
    () => normalizeOptions(currentQuestion?.options),
    [currentQuestion]
  );

  const selectedOption = answers[currentQId] || '';
  const isPracticeLocked = isPracticeMode && Boolean(selectedOption);
  const correctOption = isPracticeMode
    ? normalizeAnswerKey(
        currentQuestion?.correctAnswer ??
          currentQuestion?.correctOption ??
          currentQuestion?.answer,
        currentOptions
      )
    : '';

  const handleSelectOption = (optionKey) => {
    // In Practice Mode, once an option is chosen for a question, lock it permanently
    if (isPracticeMode && answers[currentQId]) {
      return;
    }
    const nextAnswers = { ...answers, [currentQId]: optionKey };
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
    scheduleAutoSave(150, { answers: nextAnswers });
  };

  const handleClearResponse = () => {
    if (isPracticeMode || !answers[currentQId]) return;
    const nextAnswers = { ...answers };
    delete nextAnswers[currentQId];
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
    scheduleAutoSave(150, { answers: nextAnswers });
  };

  const handleToggleMarkForReview = () => {
    const nextMarked = markedIds.includes(currentQId)
      ? markedIds.filter((id) => id !== currentQId)
      : [...markedIds, currentQId];
    markedIdsRef.current = nextMarked;
    setMarkedIds(nextMarked);
    scheduleAutoSave(150, { markedForReview: nextMarked });
  };

  const handleSaveAndNext = () => {
    if (currentIndex < questions.length - 1) {
      goToQuestion(currentIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      goToQuestion(currentIndex - 1);
    }
  };

  const answeredCount = Object.keys(answers).filter((k) => Boolean(answers[k])).length;
  const isLowTime = timeLeft !== null && timeLeft <= 300;

  const subjectCounts = useMemo(() => {
    const counts = { Physics: 0, Chemistry: 0, Botany: 0, Zoology: 0 };
    questions.forEach((q) => {
      if (q?.subject && counts[q.subject] !== undefined) {
        counts[q.subject] += 1;
      }
    });
    return counts;
  }, [questions]);

  const handleSelectSubjectTab = (tab) => {
    setActiveSubjectTab(tab);
    if (tab !== 'All') {
      const firstIdx = questions.findIndex(
        (q) => String(q?.subject || '').toLowerCase() === tab.toLowerCase()
      );
      if (firstIdx !== -1) {
        goToQuestion(firstIdx);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-vh-100 d-flex flex-column align-items-center justify-content-center">
        <div className="spinner-border text-teal" role="status" />
        <p className="text-muted mt-3 mb-0">Loading exam paper &amp; timer...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger rounded-4 p-4">
          <h4 className="h5 fw-bold mb-2">Cannot open exam</h4>
          <p className="mb-3">{error}</p>
          <button
            type="button"
            className="btn btn-teal"
            onClick={() => navigate('/dashboard')}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="container py-5">
        <div className="alert alert-warning rounded-4 p-4">
          <h4 className="h5 fw-bold mb-2">No questions found</h4>
          <p className="mb-3">This test does not contain any questions yet.</p>
          <button
            type="button"
            className="btn btn-teal"
            onClick={() => navigate('/dashboard')}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const questionSubject = currentQuestion.subject || 'General';
  const explanationText = isPracticeMode
    ? currentQuestion.explanation ||
      currentQuestion.reason ||
      currentQuestion.solution ||
      ''
    : '';

  return (
    <div className="min-vh-100 d-flex flex-column">
      {/* Sticky Exam Header Bar */}
      <header className="exam-header shadow-sm py-2 py-md-3">
        <div className="container-fluid px-3 px-lg-4">
          <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-2">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <h1 className="h5 fw-bold text-dark mb-0 text-break">
                {testData?.title || testData?.name || 'NEET Mock Test'}
              </h1>
              <span
                className={`badge rounded-pill px-3 py-2 ${
                  mode === 'practice'
                    ? 'bg-teal text-white'
                    : 'bg-success text-white'
                }`}
              >
                {mode === 'practice' ? 'Practice Mode' : 'Test Mode'}
              </span>
            </div>

            <div className="d-flex align-items-center justify-content-between justify-content-md-end gap-2 gap-md-3 flex-wrap">
              {saveStatus === 'saving' && (
                <span className="small text-muted">Saving progress...</span>
              )}
              {saveStatus === 'saved' && (
                <span className="small text-success fw-medium">
                  Progress Saved
                </span>
              )}
              {saveStatus === 'error' && (
                <span className="small text-danger fw-medium">Save Failed</span>
              )}

              <div
                className={`px-3 py-1 rounded-3 border fw-bold font-monospace ${
                  isLowTime
                    ? 'bg-danger-subtle text-danger border-danger'
                    : 'bg-light text-dark'
                }`}
                title="Remaining Time"
              >
                {formatTime(timeLeft)}
              </div>

              <button
                type="button"
                className="btn btn-neet-green px-3 py-2"
                onClick={() => setShowSubmitModal(true)}
                disabled={submitting}
              >
                Submit Test
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container-fluid px-3 px-lg-4 py-4 flex-grow-1">
        {/* NTA-style Subject Section Tabs */}
        <div className="bg-white border rounded-4 p-2 p-md-3 mb-4 shadow-sm d-flex flex-wrap align-items-center gap-2">
          <span className="small fw-semibold text-muted me-1 px-1">
            Sections:
          </span>
          {['All', 'Physics', 'Chemistry', 'Botany', 'Zoology'].map((tab) => {
            const count =
              tab === 'All' ? questions.length : subjectCounts[tab] || 0;
            const isActive = activeSubjectTab === tab;
            const isDisabled = tab !== 'All' && count === 0;

            return (
              <button
                key={tab}
                type="button"
                disabled={isDisabled}
                className={`category-pill ${isActive ? 'active' : ''}`}
                style={isDisabled ? { opacity: 0.45, cursor: 'not-allowed' } : undefined}
                onClick={() => handleSelectSubjectTab(tab)}
              >
                {tab} ({count})
              </button>
            );
          })}
        </div>

        <div className="row g-4">
          {/* Left 8 Columns: Question Area */}
          <div className="col-12 col-lg-8">
            <div className="bg-white border rounded-4 p-3 p-md-4 shadow-sm">
              {/* Question Top Metadata */}
              <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 pb-3 mb-3 border-bottom">
                <div className="d-flex align-items-center gap-2">
                  <span
                    className={`badge rounded-pill px-3 py-2 ${getSubjectBadgeStyle(
                      questionSubject
                    )}`}
                  >
                    {questionSubject}
                  </span>
                  <span className="fw-bold text-dark">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                </div>

                <div className="d-flex align-items-center gap-2">
                  {isPracticeLocked && (
                    <span className="badge bg-secondary-subtle text-secondary-emphasis border">
                      Answer Locked
                    </span>
                  )}
                  {markedIds.includes(currentQId) && (
                    <span
                      className="badge"
                      style={{ backgroundColor: '#f3e8ff', color: '#6f42c1' }}
                    >
                      Marked for Review
                    </span>
                  )}
                  <span className="badge bg-light text-dark border">
                    Marks: +4 / -1
                  </span>
                </div>
              </div>

              {/* Question Text */}
              <div className="mb-4">
                <p
                  className="fs-5 fw-medium text-dark mb-3 text-break"
                  style={{ lineHeight: 1.6, whiteSpace: 'pre-line' }}
                >
                  {currentQuestion.questionText ||
                    currentQuestion.question ||
                    currentQuestion.text}
                </p>

                {currentQuestion.imageUrl && (
                  <div className="mb-3">
                    <img
                      src={currentQuestion.imageUrl}
                      alt={`Question ${currentIndex + 1} diagram`}
                      className="img-fluid rounded border"
                      style={{ maxHeight: '280px' }}
                    />
                  </div>
                )}
              </div>

              {/* 4 Clickable Option Cards */}
              <div className="d-grid gap-3 mb-4" role="radiogroup">
                {currentOptions.map((opt) => {
                  const isSelected = selectedOption === opt.key;
                  const isCorrectOpt =
                    isPracticeMode && correctOption === opt.key;

                  let stateClass = '';
                  if (isPracticeMode && selectedOption) {
                    if (isCorrectOpt) {
                      stateClass = 'option-correct';
                    } else if (isSelected && !isCorrectOpt) {
                      stateClass = 'option-wrong';
                    }
                  } else if (isSelected) {
                    stateClass = 'selected';
                  }

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={isPracticeLocked}
                      className={`option-card ${stateClass} ${
                        isPracticeLocked ? 'locked' : ''
                      }`}
                      onClick={() => handleSelectOption(opt.key)}
                    >
                      <span className="option-key">{opt.key}</span>
                      <div className="flex-grow-1 pt-1">
                        <span className="text-dark">{opt.text}</span>
                      </div>
                      {isPracticeMode && selectedOption && isCorrectOpt && (
                        <span className="badge bg-success ms-auto align-self-center">
                          Correct
                        </span>
                      )}
                      {isPracticeMode &&
                        selectedOption &&
                        isSelected &&
                        !isCorrectOpt && (
                          <span className="badge bg-danger ms-auto align-self-center">
                            Your Choice
                          </span>
                        )}
                    </button>
                  );
                })}
              </div>

              {/* Practice Mode Instant Explanation Box */}
              {isPracticeMode && selectedOption && (
                <div className="explanation-box mb-4">
                  <div className="fw-bold text-success mb-1">
                    Explanation / Reason
                    {correctOption ? ` (Correct Answer: Option ${correctOption})` : ''}
                  </div>
                  <p className="mb-0 small text-dark" style={{ whiteSpace: 'pre-line' }}>
                    {explanationText ||
                      'Review NCERT concepts for this topic to verify why this option is correct.'}
                  </p>
                </div>
              )}

              {/* Bottom Navigation Controls */}
              <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-3 border-top">
                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={currentIndex === 0}
                    onClick={handlePrevious}
                  >
                    Previous
                  </button>
                  {!isPracticeLocked && (
                    <button
                      type="button"
                      className="btn btn-outline-danger"
                      disabled={!selectedOption}
                      onClick={handleClearResponse}
                    >
                      Clear Response
                    </button>
                  )}
                </div>

                <div className="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn"
                    style={{
                      borderColor: '#6f42c1',
                      color: markedIds.includes(currentQId) ? '#fff' : '#6f42c1',
                      backgroundColor: markedIds.includes(currentQId)
                        ? '#6f42c1'
                        : 'transparent',
                    }}
                    onClick={handleToggleMarkForReview}
                  >
                    {markedIds.includes(currentQId)
                      ? 'Unmark Review'
                      : 'Mark for Review'}
                  </button>

                  <button
                    type="button"
                    className="btn btn-teal px-4"
                    onClick={handleSaveAndNext}
                    disabled={currentIndex >= questions.length - 1}
                  >
                    Save &amp; Next
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right 4 Columns: Question Palette Sidebar */}
          <div className="col-12 col-lg-4">
            <QuestionPalette
              questions={questions}
              currentIndex={currentIndex}
              answers={answers}
              visitedIds={visitedIds}
              markedIds={markedIds}
              subjectFilter={activeSubjectTab}
              onJumpTo={goToQuestion}
            />
          </div>
        </div>
      </main>

      <ConfirmSubmitModal
        show={showSubmitModal}
        totalQuestions={questions.length}
        answeredCount={answeredCount}
        markedCount={markedIds.length}
        submitting={submitting}
        onCancel={() => setShowSubmitModal(false)}
        onConfirm={() => handleSubmitExam(false)}
      />

      <ToastAlert toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default ExamPage;
