import type { ArxivFieldGroup } from '../types/arxiv';

export const ARXIV_FIELD_GROUPS: ArxivFieldGroup[] = [
  {
    id: 'cs',
    label: 'Computer Science',
    archiveCode: 'cs',
    fields: [
      { code: 'cs.AI', name: 'Artificial Intelligence' },
      { code: 'cs.LG', name: 'Machine Learning' },
      { code: 'cs.CL', name: 'Computation and Language' },
      { code: 'cs.CV', name: 'Computer Vision & Pattern Recognition' },
      { code: 'cs.RO', name: 'Robotics' },
      { code: 'cs.CR', name: 'Cryptography and Security' },
      { code: 'cs.DB', name: 'Databases' },
      { code: 'cs.DC', name: 'Distributed & Cluster Computing' },
      { code: 'cs.DS', name: 'Data Structures & Algorithms' },
      { code: 'cs.GT', name: 'Computer Science & Game Theory' },
      { code: 'cs.HC', name: 'Human-Computer Interaction' },
      { code: 'cs.IR', name: 'Information Retrieval' },
      { code: 'cs.IT', name: 'Information Theory' },
      { code: 'cs.NE', name: 'Neural and Evolutionary Computing' },
      { code: 'cs.PL', name: 'Programming Languages' },
      { code: 'cs.SE', name: 'Software Engineering' },
      { code: 'cs.SY', name: 'Systems and Control' },
    ],
  },
  {
    id: 'physics',
    label: 'Physics & Quantum',
    archiveCode: 'physics',
    fields: [
      { code: 'quant-ph', name: 'Quantum Physics' },
      { code: 'astro-ph', name: 'Astrophysics' },
      { code: 'cond-mat', name: 'Condensed Matter' },
      { code: 'gr-qc', name: 'General Relativity & Quantum Cosmology' },
      { code: 'hep-th', name: 'High Energy Physics - Theory' },
      { code: 'hep-ph', name: 'High Energy Physics - Phenomenology' },
      { code: 'hep-ex', name: 'High Energy Physics - Experiment' },
      { code: 'math-ph', name: 'Mathematical Physics' },
      { code: 'nlin', name: 'Nonlinear Sciences' },
      { code: 'physics.comp-ph', name: 'Computational Physics' },
      { code: 'physics.flu-dyn', name: 'Fluid Dynamics' },
      { code: 'physics.optics', name: 'Optics' },
      { code: 'physics.soc-ph', name: 'Physics and Society' },
    ],
  },
  {
    id: 'math',
    label: 'Mathematics',
    archiveCode: 'math',
    fields: [
      { code: 'math.OC', name: 'Optimization and Control' },
      { code: 'math.ST', name: 'Statistics Theory' },
      { code: 'math.PR', name: 'Probability' },
      { code: 'math.NA', name: 'Numerical Analysis' },
      { code: 'math.CO', name: 'Combinatorics' },
      { code: 'math.AG', name: 'Algebraic Geometry' },
      { code: 'math.AP', name: 'Analysis of PDEs' },
      { code: 'math.AT', name: 'Algebraic Topology' },
      { code: 'math.DG', name: 'Differential Geometry' },
      { code: 'math.FA', name: 'Functional Analysis' },
      { code: 'math.NT', name: 'Number Theory' },
    ],
  },
  {
    id: 'stat',
    label: 'Statistics',
    archiveCode: 'stat',
    fields: [
      { code: 'stat.ML', name: 'Machine Learning (Statistics)' },
      { code: 'stat.ME', name: 'Methodology' },
      { code: 'stat.TH', name: 'Statistics Theory' },
      { code: 'stat.AP', name: 'Applications' },
      { code: 'stat.CO', name: 'Computation' },
    ],
  },
  {
    id: 'eess',
    label: 'Electrical Engineering & Systems',
    archiveCode: 'eess',
    fields: [
      { code: 'eess.AS', name: 'Audio and Speech Processing' },
      { code: 'eess.IV', name: 'Image and Video Processing' },
      { code: 'eess.SP', name: 'Signal Processing' },
      { code: 'eess.SY', name: 'Systems and Control' },
    ],
  },
  {
    id: 'q-bio',
    label: 'Quantitative Biology',
    archiveCode: 'q-bio',
    fields: [
      { code: 'q-bio.BM', name: 'Biomolecules' },
      { code: 'q-bio.GN', name: 'Genomics' },
      { code: 'q-bio.NC', name: 'Neurons and Cognition' },
      { code: 'q-bio.QM', name: 'Quantitative Methods' },
    ],
  },
  {
    id: 'q-fin',
    label: 'Quantitative Finance',
    archiveCode: 'q-fin',
    fields: [
      { code: 'q-fin.CP', name: 'Computational Finance' },
      { code: 'q-fin.PM', name: 'Portfolio Management' },
      { code: 'q-fin.RM', name: 'Risk Management' },
      { code: 'q-fin.ST', name: 'Statistical Finance' },
    ],
  },
  {
    id: 'econ',
    label: 'Economics',
    archiveCode: 'econ',
    fields: [
      { code: 'econ.EM', name: 'Econometrics' },
      { code: 'econ.GN', name: 'General Economics' },
      { code: 'econ.TH', name: 'Theoretical Economics' },
    ],
  },
];

export const ALL_ARXIV_FIELDS = ARXIV_FIELD_GROUPS.flatMap((group) => group.fields);

export const ALL_ARCHIVE_RSS_CODES = [
  'cs',
  'stat',
  'math',
  'quant-ph',
  'physics',
  'eess',
  'q-bio',
  'q-fin',
  'econ',
];

export function getFieldDisplayName(code: string): string {
  if (code === 'all') return 'All Fields';
  const match = ALL_ARXIV_FIELDS.find((f) => f.code.toLowerCase() === code.toLowerCase());
  return match ? `${match.code} — ${match.name}` : code;
}
