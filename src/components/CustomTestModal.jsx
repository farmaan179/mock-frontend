import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SUBJECT_LIST, SUBJECT_CHAPTERS } from '../utils/neetHelpers';
import { createCustomTest } from '../services/testService';
import { getApiErrorMessage } from '../services/api';

function CustomTestModal({ show, onClose, onCreated, onError }) {
  const navigate = useNavigate();
  const [title, setTitle] = useState('My Custom NEET Practice Test');
  const [selectedSubjects, setSelectedSubjects] = useState([...SUBJECT_LIST]);
  const [chapterBySubject, setChapterBySubject] = useState({
    Botany: 'All',
    Chemistry: 'All',
    Physics: 'All',
    Zoology: 'All',
  });
  const [questionCount, setQuestionCount] = useState(45);
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [mode, setMode] = useState('practice');
  const [loading, setLoading] = useState(false);

  if (!show) return null;

  const toggleSubject = (subject) => {
    setSelectedSubjects((prev) =>
      prev.includes(subject)
        ? prev.filter((item) => item !== subject)
        : [...prev, subject]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedSubjects.length === 0) {
      onError?.('Please select at least one subject for your custom test.');
      return;
    }

    setLoading(true);
    try {
      const chapters = {};
      selectedSubjects.forEach((subj) => {
        chapters[subj] = chapterBySubject[subj] || 'All';
      });

      const res = await createCustomTest({
        title: title.trim() || 'Custom NEET Mock Test',
        subjects: selectedSubjects,
        chapters,
        questionCount: Number(questionCount),
        durationMinutes: Number(durationMinutes),
        mode,
      });

      const createdTest = res?.test || res?.data || res;
      const newTestId = createdTest?._id || createdTest?.id || createdTest?.testId;

      onCreated?.(createdTest);
      onClose();

      if (newTestId) {
        navigate(`/exam/${newTestId}?mode=${mode}`);
      }
    } catch (err) {
      onError?.(
        getApiErrorMessage(err, 'Could not create custom test right now.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="modal d-block react-modal-backdrop"
      tabIndex="-1"
      role="dialog"
      aria-modal="true"
    >
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content border-0 shadow-lg rounded-4">
          <div className="modal-header border-bottom px-4 py-3">
            <div>
              <h5 className="modal-title fw-bold mb-0">Create Custom Test</h5>
              <small className="text-muted">
                Build a tailored test from Botany, Chemistry, Physics &amp; Zoology
              </small>
            </div>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={onClose}
            />
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body p-4">
              <div className="mb-3">
                <label htmlFor="customTestTitle" className="form-label fw-semibold small">
                  Test Title
                </label>
                <input
                  id="customTestTitle"
                  type="text"
                  className="form-control"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-semibold small">
                  Select Subjects &amp; Chapters
                </label>
                <div className="row g-3">
                  {SUBJECT_LIST.map((subject) => {
                    const checked = selectedSubjects.includes(subject);
                    return (
                      <div key={subject} className="col-12 col-md-6">
                        <div className="p-3 rounded-3 border bg-light">
                          <div className="form-check mb-2">
                            <input
                              id={`custom-subj-${subject}`}
                              className="form-check-input"
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSubject(subject)}
                            />
                            <label
                              htmlFor={`custom-subj-${subject}`}
                              className="form-check-label fw-semibold"
                            >
                              {subject}
                            </label>
                          </div>
                          <select
                            className="form-select form-select-sm"
                            disabled={!checked}
                            value={chapterBySubject[subject]}
                            onChange={(e) =>
                              setChapterBySubject((prev) => ({
                                ...prev,
                                [subject]: e.target.value,
                              }))
                            }
                          >
                            {SUBJECT_CHAPTERS[subject].map((chap) => (
                              <option key={chap} value={chap}>
                                {chap}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="row g-3">
                <div className="col-12 col-md-4">
                  <label htmlFor="customQCount" className="form-label fw-semibold small">
                    Questions
                  </label>
                  <select
                    id="customQCount"
                    className="form-select"
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                  >
                    <option value={15}>15 Questions</option>
                    <option value={30}>30 Questions</option>
                    <option value={45}>45 Questions</option>
                    <option value={90}>90 Questions</option>
                    <option value={180}>180 Questions (Full)</option>
                  </select>
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="customDuration" className="form-label fw-semibold small">
                    Duration (Minutes)
                  </label>
                  <input
                    id="customDuration"
                    type="number"
                    min="5"
                    max="240"
                    className="form-control"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  />
                </div>

                <div className="col-12 col-md-4">
                  <label htmlFor="customMode" className="form-label fw-semibold small">
                    Launch Mode
                  </label>
                  <select
                    id="customMode"
                    className="form-select"
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                  >
                    <option value="practice">Practice Mode</option>
                    <option value="test">Test Mode</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="modal-footer border-top px-4 py-3">
              <button
                type="button"
                className="btn btn-light border"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-teal px-4"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      role="status"
                      aria-hidden="true"
                    />
                    Creating...
                  </>
                ) : (
                  'Create & Start Test'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default CustomTestModal;

