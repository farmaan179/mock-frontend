import { Link, useNavigate } from 'react-router-dom';

const NEET_INFO_LINKS = [
  { label: 'NEET 2026', category: 'NEET' },
  { label: 'NEET Syllabus', category: 'All' },
  { label: 'NEET Application Process', category: 'NEET' },
  { label: 'NEET Seat Intake', category: 'NEET' },
  { label: 'NEET Previous Year Papers', category: 'AIPMT' },
];

const COURSE_TEST_LINKS = [
  { label: 'NEET Mock Series', category: 'NEETprep Test Series' },
  { label: 'Practice Mode', category: 'Part-Tests' },
  { label: 'Full Length Test Mode', category: 'NEET' },
  { label: 'MBBS Abroad Guidance', category: 'All' },
  { label: 'All Tests', category: 'All' },
];

const COMPANY_LINKS = [
  { label: 'About Us', to: '/dashboard' },
  { label: 'Terms of Use', to: '/dashboard' },
  { label: 'Privacy Policy', to: '/dashboard' },
  { label: 'Refund Policy', to: '/dashboard' },
];

const SUBJECT_COLUMNS = [
  {
    title: 'Botany Questions',
    subject: 'Botany',
    chapters: [
      'Living World',
      'Biological Classification',
      'Plant Kingdom',
      'Morphology of Flowering Plants',
      'Cell: Unit of Life',
    ],
  },
  {
    title: 'Chemistry Questions',
    subject: 'Chemistry',
    chapters: [
      'Some Basic Concepts of Chemistry',
      'Structure of Atom',
      'Chemical Bonding',
      'Thermodynamics',
      'Electrochemistry',
    ],
  },
  {
    title: 'Physics Questions',
    subject: 'Physics',
    chapters: [
      'Units and Measurement',
      'Motion in a Straight Line',
      'Laws of Motion',
      'Work, Energy and Power',
      'Electrostatics',
    ],
  },
  {
    title: 'Zoology Questions',
    subject: 'Zoology',
    chapters: [
      'Animal Kingdom',
      'Biomolecules',
      'Digestion and Absorption',
      'Breathing and Exchange of Gases',
      'Body Fluids and Circulation',
    ],
  },
];

function Footer() {
  const navigate = useNavigate();

  const handleSubjectNavigate = (subject) => {
    navigate(`/dashboard?subject=${encodeURIComponent(subject)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategoryNavigate = (category) => {
    const query =
      category && category !== 'All'
        ? `?category=${encodeURIComponent(category)}`
        : '';
    navigate(`/dashboard${query}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="neet-footer mt-auto">
      <div className="container py-5">
        {/* Top Row (4 Columns) */}
        <div className="row g-4 pb-4">
          {/* Column 1: Brand & Contact */}
          <div className="col-12 col-md-6 col-lg-3">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span
                className="d-inline-flex align-items-center justify-content-center rounded-circle bg-teal text-white"
                style={{ width: '36px', height: '36px' }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </span>
              <span className="fs-5 fw-bold text-white">NEET Mock Portal</span>
            </div>

            <ul className="list-unstyled small mb-3 d-grid gap-2">
              <li className="d-flex align-items-start gap-2">
                <span className="fw-semibold text-white">Phone:</span>
                <a href="tel:1234567891" className="neet-footer-link">
                  1234567891
                </a>
              </li>
              <li className="d-flex align-items-start gap-2">
                <span className="fw-semibold text-white">Email:</span>
                <a
                  href="mailto:neetmock@gmail.com"
                  className="neet-footer-link"
                >
                  neetmock@gmail.com
                </a>
              </li>
              <li className="d-flex align-items-start gap-2">
                <span className="fw-semibold text-white">Office:</span>
                <span>SR Nagar, Hyderabad, Telangana</span>
              </li>
            </ul>

            <div className="d-flex flex-wrap gap-2">
              <a
                href="#facebook"
                aria-label="Facebook"
                className="neet-social-btn"
                onClick={(e) => e.preventDefault()}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M13.5 9H16V6h-2.5C11.6 6 10 7.6 10 9.5V11H8v3h2v7h3v-7h2.3l.7-3H13v-1.5c0-.3.2-.5.5-.5z" />
                </svg>
              </a>
              <a
                href="#instagram"
                aria-label="Instagram"
                className="neet-social-btn"
                onClick={(e) => e.preventDefault()}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="#youtube"
                aria-label="YouTube"
                className="neet-social-btn"
                onClick={(e) => e.preventDefault()}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.8 4.7 12 4.7 12 4.7s-5.8 0-7.6.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8zM10 15V9l5 3-5 3z" />
                </svg>
              </a>
              <a
                href="#telegram"
                aria-label="Telegram"
                className="neet-social-btn"
                onClick={(e) => e.preventDefault()}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21.2 4.4L2.9 11.5c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.4c.2.6.1.8.8.8.5 0 .8-.2 1.1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.8-1.7z" />
                </svg>
              </a>
              <a
                href="#linkedin"
                aria-label="LinkedIn"
                className="neet-social-btn"
                onClick={(e) => e.preventDefault()}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M6.5 8.5a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6zM5 10h3v9H5v-9zm5 0h2.9v1.3h.1c.4-.8 1.4-1.6 2.9-1.6 3.1 0 3.7 2 3.7 4.7V19h-3v-4c0-1 0-2.2-1.4-2.2s-1.6 1.1-1.6 2.1V19h-3v-9z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Column 2: NEET Information */}
          <div className="col-12 col-sm-6 col-lg-3">
            <h3 className="neet-footer-heading">NEET Information</h3>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              {NEET_INFO_LINKS.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    className="neet-footer-link"
                    onClick={() => handleCategoryNavigate(item.category)}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Courses & Tests */}
          <div className="col-12 col-sm-6 col-lg-3">
            <h3 className="neet-footer-heading">Courses &amp; Tests</h3>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              {COURSE_TEST_LINKS.map((item) => (
                <li key={item.label}>
                  <button
                    type="button"
                    className="neet-footer-link"
                    onClick={() => handleCategoryNavigate(item.category)}
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Company */}
          <div className="col-12 col-sm-6 col-lg-3">
            <h3 className="neet-footer-heading">Company</h3>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              {COMPANY_LINKS.map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="neet-footer-link"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <hr className="neet-footer-divider my-3" />

        {/* Second Row: 4 Subject Question Columns */}
        <div className="row g-4 pt-3">
          {SUBJECT_COLUMNS.map((col) => (
            <div key={col.subject} className="col-12 col-sm-6 col-lg-3">
              <h3 className="neet-footer-heading">{col.title}</h3>
              <ul className="list-unstyled d-grid gap-2 mb-0">
                {col.chapters.map((chapter) => (
                  <li key={chapter}>
                    <button
                      type="button"
                      className="neet-footer-link"
                      onClick={() => handleSubjectNavigate(col.subject)}
                    >
                      {chapter}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Copyright Bar */}
      <div className="neet-footer-bottom py-3 border-top border-secondary border-opacity-25">
        <div className="container text-center small">
          &copy; 2026 NEET Mock Portal. All rights reserved.
        </div>
      </div>
    </footer>
  );
}

export default Footer;
