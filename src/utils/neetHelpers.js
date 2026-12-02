export const SUBJECT_LIST = ['Botany', 'Chemistry', 'Physics', 'Zoology'];

export const SUBJECT_CHAPTERS = {
  Botany: [
    'All',
    'The Living World',
    'Biological Classification',
    'Plant Kingdom',
    'Morphology of Flowering Plants',
    'Anatomy of Flowering Plants',
    'Cell: The Unit of Life',
    'Cell Cycle and Cell Division',
    'Photosynthesis in Higher Plants',
    'Respiration in Plants',
    'Plant Growth and Development',
    'Sexual Reproduction in Flowering Plants',
    'Principles of Inheritance and Variation',
    'Molecular Basis of Inheritance',
    'Organisms and Populations',
    'Ecosystem',
    'Biodiversity and Conservation',
  ],
  Chemistry: [
    'All',
    'Some Basic Concepts of Chemistry',
    'Structure of Atom',
    'Classification of Elements and Periodicity',
    'Chemical Bonding and Molecular Structure',
    'Thermodynamics',
    'Equilibrium',
    'Redox Reactions',
    'Organic Chemistry: Basic Principles',
    'Hydrocarbons',
    'Solutions',
    'Electrochemistry',
    'Chemical Kinetics',
    'd and f Block Elements',
    'Coordination Compounds',
    'Aldehydes, Ketones and Carboxylic Acids',
    'Biomolecules',
  ],
  Physics: [
    'All',
    'Units and Measurements',
    'Motion in a Straight Line',
    'Motion in a Plane',
    'Laws of Motion',
    'Work, Energy and Power',
    'Rotational Motion',
    'Gravitation',
    'Thermodynamics',
    'Oscillations and Waves',
    'Electrostatics',
    'Current Electricity',
    'Moving Charges and Magnetism',
    'Electromagnetic Induction',
    'Ray Optics and Optical Instruments',
    'Wave Optics',
    'Dual Nature of Radiation and Matter',
    'Semiconductor Electronics',
  ],
  Zoology: [
    'All',
    'Animal Kingdom',
    'Structural Organisation in Animals',
    'Biomolecules',
    'Breathing and Exchange of Gases',
    'Body Fluids and Circulation',
    'Excretory Products and their Elimination',
    'Locomotion and Movement',
    'Neural Control and Coordination',
    'Chemical Coordination and Integration',
    'Human Reproduction',
    'Reproductive Health',
    'Evolution',
    'Human Health and Disease',
    'Biotechnology: Principles and Processes',
    'Biotechnology and its Applications',
  ],
};

export const CATEGORY_TABS = [
  'All',
  'Part-Tests',
  'NEETprep Test Series',
  'NEET',
  'AIPMT',
];

export const OPTION_KEYS = ['A', 'B', 'C', 'D'];

export const formatTime = (totalSeconds) => {
  const safeSeconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hrs = Math.floor(safeSeconds / 3600);
  const mins = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
};

export const normalizeOptions = (options) => {
  if (!options) return [];

  if (Array.isArray(options)) {
    return options.slice(0, 4).map((opt, idx) => {
      const fallbackKey = OPTION_KEYS[idx] || String.fromCharCode(65 + idx);
      if (typeof opt === 'string') {
        return { key: fallbackKey, text: opt };
      }
      const key = String(
        opt.key || opt.label || opt.option || fallbackKey
      ).toUpperCase();
      const text = opt.text ?? opt.value ?? opt.labelText ?? '';
      return { key, text };
    });
  }

  if (typeof options === 'object') {
    return OPTION_KEYS.filter((k) => options[k] !== undefined || options[k.toLowerCase()] !== undefined).map(
      (k) => ({
        key: k,
        text: options[k] ?? options[k.toLowerCase()],
      })
    );
  }

  return [];
};

export const normalizeAnswerKey = (rawAnswer, options = []) => {
  if (rawAnswer === null || rawAnswer === undefined || rawAnswer === '') {
    return '';
  }

  if (typeof rawAnswer === 'number' && rawAnswer >= 0 && rawAnswer < 4) {
    return OPTION_KEYS[rawAnswer];
  }

  const trimmed = String(rawAnswer).trim();
  const upper = trimmed.toUpperCase();
  if (OPTION_KEYS.includes(upper)) {
    return upper;
  }

  if (/^[0-3]$/.test(trimmed)) {
    return OPTION_KEYS[Number(trimmed)];
  }

  const normalizedOpts = normalizeOptions(options);
  const matched = normalizedOpts.find(
    (opt) => String(opt.text).trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (matched) return matched.key;

  return upper;
};

export const getSubjectBadgeStyle = (subject = '') => {
  const s = String(subject).toLowerCase();
  if (s.includes('physics')) return 'bg-primary-subtle text-primary border border-primary-subtle';
  if (s.includes('chemistry')) return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
  if (s.includes('botany')) return 'bg-success-subtle text-success border border-success-subtle';
  if (s.includes('zoology')) return 'bg-info-subtle text-info-emphasis border border-info-subtle';
  return 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle';
};

export const extractTestsArray = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.tests)) return res.tests;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.data?.tests)) return res.data.tests;
  return [];
};

