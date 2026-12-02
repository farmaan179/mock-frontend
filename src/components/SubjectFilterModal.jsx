import { useState } from 'react';
import { SUBJECT_LIST, SUBJECT_CHAPTERS } from '../utils/neetHelpers';

function SubjectFilterModal({
  initialFilters,
  onApply,
  onReset,
  onClose,
}) {
  const [selectedSubject, setSelectedSubject] = useState(
    initialFilters?.subject || 'All'
  );
  const [chapterBySubject, setChapterBySubject] = useState(
    initialFilters?.chapterBySubject || {
      Botany: 'All',
      Chemistry: 'All',
      Physics: 'All',
      Zoology: 'All',
    }
  );

  const handleChapterChange = (subject, chapter) => {
    setChapterBySubject((prev) => ({ ...prev, [subject]: chapter }));
    if (chapter !== 'All') {
      setSelectedSubject(subject);
    }
  };

  const handleApply = () => {
    const activeChapter =
      selectedSubject !== 'All'
        ? chapterBySubject[selectedSubject] || 'All'
        : 'All';
    onApply({
      subject: selectedSubject,
      chapter: activeChapter,
      chapterBySubject,
    });
    onClose();
  };

  const handleReset = () => {
    const resetMap = {
      Botany: 'All',
      Chemistry: 'All',
      Physics: 'All',
      Zoology: 'All',
    };
    setSelectedSubject('All');
    setChapterBySubject(resetMap);
    onReset();
    onClose();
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
              <h5 className="modal-title fw-bold mb-0">
                Subject &amp; Chapter Filter
              </h5>
              <small className="text-muted">
                Filter mock papers by NEET subjects and chapters
              </small>
            </div>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              onClick={onClose}
            />
          </div>

          <div className="modal-body p-4">
            <div className="mb-4">
              <label className="form-label fw-semibold small text-uppercase text-muted">
                Focus Subject
              </label>
              <div className="d-flex flex-wrap gap-2">
                {['All', ...SUBJECT_LIST].map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    className={`category-pill ${
                      selectedSubject === subj ? 'active' : ''
                    }`}
                    onClick={() => setSelectedSubject(subj)}
                  >
                    {subj === 'All' ? 'All Subjects' : subj}
                  </button>
                ))}
              </div>
            </div>

            <div className="row g-3">
              {SUBJECT_LIST.map((subject) => (
                <div key={subject} className="col-12 col-md-6">
                  <div
                    className={`p-3 rounded-3 border ${
                      selectedSubject === subject
                        ? 'border-2 border-success bg-light'
                        : 'bg-white'
                    }`}
                  >
                    <label
                      htmlFor={`filter-${subject}`}
                      className="form-label fw-semibold mb-2 d-flex justify-content-between align-items-center"
                    >
                      <span>{subject}</span>
                      {chapterBySubject[subject] !== 'All' && (
                        <span className="badge bg-teal-soft">Filtered</span>
                      )}
                    </label>
                    <select
                      id={`filter-${subject}`}
                      className="form-select form-select-sm"
                      value={chapterBySubject[subject] || 'All'}
                      onChange={(e) =>
                        handleChapterChange(subject, e.target.value)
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
              ))}
            </div>
          </div>

          <div className="modal-footer border-top px-4 py-3 d-flex justify-content-between">
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={handleReset}
            >
              Reset All
            </button>
            <div className="d-flex gap-2">
              <button
                type="button"
                className="btn btn-light border"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-teal px-4"
                onClick={handleApply}
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SubjectFilterModal;
