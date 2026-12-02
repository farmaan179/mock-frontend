import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import AttemptHistoryModal from '../components/AttemptHistoryModal';
import Footer from '../components/Footer';
import { getTestResult } from '../services/testService';
import { getApiErrorMessage } from '../services/api';
import {
  getSubjectBadgeStyle,
  normalizeAnswerKey,
  normalizeOptions,
} from '../utils/neetHelpers';

const REVIEW_TABS = [
  { key: 'all', label: 'All' },
  { key: 'incorrect', label: 'Incorrect Only' },
  { key: 'correct', label: 'Correct' },
  { key: 'unattempted', label: 'Unattempted' },
];

function ResultPage() {
  const { attemptId } = useParams();
  const [resultData, setResultData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  useEffect(() => {
    let active = true;

    const loadResult = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getTestResult(attemptId);
        const payload = res?.result || res?.attempt || res?.data || res;
        if (active) setResultData(payload);
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load test result.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadResult();
    return () => {
      active = false;
    };
  }, [attemptId]);

  const reviewQuestions = useMemo(() => {
    if (!resultData) return [];

    // Support multiple possible backend payload structures:
    // 1. resultData.questions / resultData.review / resultData.detailedAnswers
    // 2. resultData.testId.questions combined with resultData.answers
    const rawList =
      resultData.review ||
      resultData.detailedAnswers ||
      resultData.questions ||
      resultData.test?.questions ||
      resultData.testId?.questions ||
      [];

    const answersSource = resultData.answers || {};

    return rawList.map((item, idx) => {
      const qObj = item.question && typeof item.question === 'object' ? item.question : item;
      const qId = String(qObj._id || qObj.id || item.questionId || idx);
      const options = normalizeOptions(qObj.options || item.options);

      let rawSelected =
        item.selectedOption ??
        item.userAnswer ??
        item.givenAnswer ??
        '';

      if (!rawSelected) {
        if (Array.isArray(answersSource)) {
          const found = answersSource.find(
            (a) => String(a.questionId) === qId
          );
          rawSelected = found?.selectedOption || '';
        } else if (typeof answersSource === 'object') {
          rawSelected = answersSource[qId] || '';
        }
      }

      const selectedKey = normalizeAnswerKey(rawSelected, options);
      const correctKey = normalizeAnswerKey(
        item.correctOption ??
          item.correctAnswer ??
          qObj.correctOption ??
          qObj.correctAnswer ??
          qObj.answer,
        options
      );

      let status = 'unattempted';
      if (selectedKey) {
        status = selectedKey === correctKey ? 'correct' : 'incorrect';
      }

      const selectedOptionObj = options.find((o) => o.key === selectedKey);
      const correctOptionObj = options.find((o) => o.key === correctKey);

      return {
        index: idx + 1,
        qId,
        subject: qObj.subject || item.subject || 'General',
        questionText:
          qObj.questionText ||
          (typeof qObj.question === 'string' ? qObj.question : '') ||
          item.questionText ||
          '',
        imageUrl: qObj.imageUrl || item.imageUrl || '',
        options,
        selectedKey,
        selectedText: selectedOptionObj?.text || '',
        correctKey,
        correctText: correctOptionObj?.text || '',
        explanation:
          item.explanation ||
          item.reason ||
          qObj.explanation ||
          qObj.reason ||
          qObj.solution ||
          '',
        status,
      };
    });
  }, [resultData]);

  const summary = useMemo(() => {
    const computedCorrect = reviewQuestions.filter(
      (q) => q.status === 'correct'
    ).length;
    const computedWrong = reviewQuestions.filter(
      (q) => q.status === 'incorrect'
    ).length;
    const computedUnattempted = reviewQuestions.filter(
      (q) => q.status === 'unattempted'
    ).length;

    const correctCount = resultData?.correctCount ?? computedCorrect;
    const wrongCount = resultData?.wrongCount ?? computedWrong;
    const unattemptedCount =
      resultData?.unattemptedCount ?? computedUnattempted;
    const totalQuestions =
      resultData?.totalQuestions ??
      (reviewQuestions.length || correctCount + wrongCount + unattemptedCount);

    const score =
      resultData?.score ?? correctCount * 4 - wrongCount * 1;
    const maxScore = resultData?.maxScore ?? totalQuestions * 4;

    const attempted = correctCount + wrongCount;
    const accuracy =
      resultData?.accuracy !== undefined
        ? Number(resultData.accuracy).toFixed(1)
        : attempted > 0
        ? ((correctCount / attempted) * 100).toFixed(1)
        : '0.0';

    return {
      score,
      maxScore,
      correctCount,
      wrongCount,
      unattemptedCount,
      totalQuestions,
      accuracy,
    };
  }, [resultData, reviewQuestions]);

  const filteredQuestions = useMemo(() => {
    if (activeTab === 'all') return reviewQuestions;
    return reviewQuestions.filter((q) => q.status === activeTab);
  }, [reviewQuestions, activeTab]);

  const testTitle =
    resultData?.testTitle ||
    resultData?.test?.title ||
    resultData?.testId?.title ||
    'NEET Mock Test Result';

  return (
    <div className="min-vh-100 d-flex flex-column">
      <Navbar onOpenHistory={() => setShowHistoryModal(true)} />

      <main className="container py-4 flex-grow-1">
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border text-teal" role="status" />
            <p className="text-muted mt-2 mb-0">Calculating score &amp; review...</p>
          </div>
        ) : error ? (
          <div className="alert alert-danger rounded-4 p-4">
            <h4 className="h5 fw-bold mb-2">Unable to load result</h4>
            <p className="mb-3">{error}</p>
            <Link to="/dashboard" className="btn btn-teal">
              Back to Dashboard
            </Link>
          </div>
        ) : (
          <>
            {/* Top Header */}
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-stretch align-items-md-center gap-3 mb-4">
              <div className="min-w-0">
                <span className="badge bg-teal-soft mb-2">
                  {resultData?.mode === 'practice'
                    ? 'Practice Mode'
                    : 'Test Mode'}{' '}
                  &bull; NEET Marking (+4 / -1)
                </span>
                <h1 className="h3 fw-bold text-dark mb-1 text-break">{testTitle}</h1>
                <p className="text-muted small mb-0 text-break">
                  Attempt ID: <code>{attemptId}</code>
                </p>
              </div>
              <Link to="/dashboard" className="btn btn-outline-teal w-100 w-md-auto flex-shrink-0">
                &larr; Back to Dashboard
              </Link>
            </div>

            {/* Score Summary Cards */}
            <div className="row g-3 mb-4">
              <div className="col-12 col-sm-6 col-lg-3">
                <div className="bg-white border rounded-4 p-3 p-md-4 h-100 shadow-sm border-top border-4 border-primary">
                  <div className="small text-muted fw-semibold text-uppercase mb-1">
                    Total Score
                  </div>
                  <div className="display-6 fw-bold text-dark">
                    {summary.score}
                    <span className="fs-6 text-muted fw-normal">
                      {' '}
                      / {summary.maxScore}
                    </span>
                  </div>
                </div>
              </div>

              <div className="col-6 col-sm-6 col-lg-2">
                <div className="bg-white border rounded-4 p-3 p-md-4 h-100 shadow-sm border-top border-4 border-success">
                  <div className="small text-muted fw-semibold text-uppercase mb-1">
                    Correct (+4)
                  </div>
                  <div className="h2 fw-bold text-success mb-0">
                    {summary.correctCount}
                  </div>
                </div>
              </div>

              <div className="col-6 col-sm-6 col-lg-2">
                <div className="bg-white border rounded-4 p-3 p-md-4 h-100 shadow-sm border-top border-4 border-danger">
                  <div className="small text-muted fw-semibold text-uppercase mb-1">
                    Wrong (-1)
                  </div>
                  <div className="h2 fw-bold text-danger mb-0">
                    {summary.wrongCount}
                  </div>
                </div>
              </div>

              <div className="col-6 col-sm-6 col-lg-2">
                <div className="bg-white border rounded-4 p-3 p-md-4 h-100 shadow-sm border-top border-4 border-secondary">
                  <div className="small text-muted fw-semibold text-uppercase mb-1">
                    Unattempted
                  </div>
                  <div className="h2 fw-bold text-secondary mb-0">
                    {summary.unattemptedCount}
                  </div>
                </div>
              </div>

              <div className="col-6 col-sm-12 col-lg-3">
                <div className="bg-white border rounded-4 p-3 p-md-4 h-100 shadow-sm border-top border-4 border-info">
                  <div className="small text-muted fw-semibold text-uppercase mb-1">
                    Accuracy %
                  </div>
                  <div className="h2 fw-bold text-teal mb-0">
                    {summary.accuracy}%
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Question-by-Question Review */}
            <div className="bg-white border rounded-4 p-3 p-md-4 shadow-sm">
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 pb-3 mb-4 border-bottom">
                <div>
                  <h2 className="h5 fw-bold text-dark mb-1">
                    Detailed Question-by-Question Review
                  </h2>
                  <p className="text-muted small mb-0">
                    Compare your selected answer with the correct solution and explanation
                  </p>
                </div>

                {/* Filter Tabs */}
                <div className="d-flex flex-wrap gap-2">
                  {REVIEW_TABS.map((tab) => {
                    const count =
                      tab.key === 'all'
                        ? reviewQuestions.length
                        : reviewQuestions.filter((q) => q.status === tab.key)
                            .length;
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        className={`category-pill ${
                          activeTab === tab.key ? 'active' : ''
                        }`}
                        onClick={() => setActiveTab(tab.key)}
                      >
                        {tab.label} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredQuestions.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  No questions found in this filter category.
                </div>
              ) : (
                <div className="d-grid gap-4">
                  {filteredQuestions.map((q) => {
                    const statusBadge =
                      q.status === 'correct'
                        ? { cls: 'bg-success text-white', label: 'Correct (+4)' }
                        : q.status === 'incorrect'
                        ? { cls: 'bg-danger text-white', label: 'Incorrect (-1)' }
                        : {
                            cls: 'bg-secondary text-white',
                            label: 'Unattempted (0)',
                          };

                    return (
                      <div
                        key={q.qId}
                        className="border rounded-4 p-3 p-md-4 bg-light bg-opacity-50"
                      >
                        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                          <div className="d-flex align-items-center gap-2">
                            <span className="fw-bold text-dark">
                              Question {q.index}
                            </span>
                            <span
                              className={`badge rounded-pill ${getSubjectBadgeStyle(
                                q.subject
                              )}`}
                            >
                              {q.subject}
                            </span>
                          </div>
                          <span className={`badge px-3 py-2 ${statusBadge.cls}`}>
                            {statusBadge.label}
                          </span>
                        </div>

                        <p
                          className="fw-medium text-dark mb-3"
                          style={{ whiteSpace: 'pre-line' }}
                        >
                          {q.questionText}
                        </p>

                        {q.imageUrl && (
                          <div className="mb-3">
                            <img
                              src={q.imageUrl}
                              alt={`Question ${q.index}`}
                              className="img-fluid rounded border"
                              style={{ maxHeight: '240px' }}
                            />
                          </div>
                        )}

                        {/* Options */}
                        <div className="row g-2 mb-3">
                          {q.options.map((opt) => {
                            const isUser = q.selectedKey === opt.key;
                            const isCorrect = q.correctKey === opt.key;

                            let optClass = 'bg-white border';
                            if (isCorrect) {
                              optClass = 'option-correct';
                            } else if (isUser && !isCorrect) {
                              optClass = 'option-wrong';
                            }

                            return (
                              <div key={opt.key} className="col-12 col-md-6">
                                <div
                                  className={`option-card py-2 px-3 h-100 ${optClass}`}
                                  style={{ cursor: 'default' }}
                                >
                                  <span className="option-key">{opt.key}</span>
                                  <div className="small pt-1 flex-grow-1">
                                    {opt.text}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Answer Summary Row */}
                        <div className="row g-2 mb-3 small">
                          <div className="col-12 col-md-6">
                            <div className="p-2 px-3 rounded-3 bg-white border">
                              <span className="text-muted">
                                User&apos;s Selected Answer:{' '}
                              </span>
                              {q.selectedKey ? (
                                <strong
                                  className={
                                    q.status === 'correct'
                                      ? 'text-success'
                                      : 'text-danger'
                                  }
                                >
                                  Option {q.selectedKey}
                                  {q.selectedText ? ` — ${q.selectedText}` : ''}
                                </strong>
                              ) : (
                                <strong className="text-secondary">
                                  Not Attempted
                                </strong>
                              )}
                            </div>
                          </div>

                          <div className="col-12 col-md-6">
                            <div className="p-2 px-3 rounded-3 bg-white border">
                              <span className="text-muted">Correct Answer: </span>
                              <strong className="text-success">
                                Option {q.correctKey || 'N/A'}
                                {q.correctText ? ` — ${q.correctText}` : ''}
                              </strong>
                            </div>
                          </div>
                        </div>

                        {/* Highlighted Reason / Explanation Box */}
                        <div className="explanation-box">
                          <div className="fw-bold text-success small text-uppercase mb-1">
                            Reason / Explanation
                          </div>
                          <p
                            className="mb-0 small text-dark"
                            style={{ whiteSpace: 'pre-line' }}
                          >
                            {q.explanation ||
                              'No additional explanation was provided for this question.'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <AttemptHistoryModal
        show={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
      />

      <Footer />
    </div>
  );
}

export default ResultPage;

