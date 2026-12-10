import { CertificateItem } from '@/types';

/**
 * Canonical curriculum metadata for Certification 04 shared across Profile, Performance, and Certificate views.
 */
export const CERTIFICATION_04_SPEC = {
  id: 'cert_4',
  title: 'AI-Native Product Management',
  certificationLabel: 'Certification 04 · Discover the right problem. Build, validate and improve.',
  whatYouLearn: 'Product discovery, prioritisation, MVP building and product metrics',
  skills: [
    'JTBD',
    'user interviews',
    'personas',
    'RICE',
    'PRDs',
    'prototyping',
    'North Star metric',
  ],
  tools: [
    { label: 'Research', items: 'ChatGPT · Claude · Perplexity · NotebookLM' },
    { label: 'Interviews & feedback', items: 'Google Forms · Typeform · Dovetail' },
    { label: 'Ideas & journeys', items: 'Miro · FigJam' },
    { label: 'Design & prototyping', items: 'Figma · Lovable · Bolt · Cursor' },
    { label: 'Docs & PRDs', items: 'Notion · Gamma' },
    { label: 'Backlog & roadmap', items: 'Jira · Linear' },
    { label: 'Analytics', items: 'Mixpanel · Amplitude · PostHog · Hotjar' },
    { label: 'Automation', items: 'n8n' },
  ],
  caseStudies: 'Cursor · Lovable · Wispr Flow · Perplexity · Duolingo',
  projects: 'Discovery brief · User-tested MVP · Onboarding & growth workflow',
  outcome: 'A PRD, a tested MVP and a product dashboard for your portfolio',
  program: 'AI-Native Project Management Program',
  issuer: 'AIvalytics Senate & Curriculum Board',
  description:
    'Product discovery, prioritisation, MVP building and product metrics. Outcome: A PRD, a tested MVP and a product dashboard for your portfolio.',
} as const;

export function buildCertification04Item(overrides: {
  issued: boolean;
  credentialId: string;
  issueDate: string;
  grade: string;
}): CertificateItem {
  return {
    id: CERTIFICATION_04_SPEC.id,
    title: CERTIFICATION_04_SPEC.title,
    certificationLabel: CERTIFICATION_04_SPEC.certificationLabel,
    issueDate: overrides.issueDate,
    credentialId: overrides.credentialId,
    status: overrides.issued ? 'Issued' : 'Pending',
    grade: overrides.grade,
    program: CERTIFICATION_04_SPEC.program,
    issuer: CERTIFICATION_04_SPEC.issuer,
    description: CERTIFICATION_04_SPEC.description,
    whatYouLearn: CERTIFICATION_04_SPEC.whatYouLearn,
    skills: [...CERTIFICATION_04_SPEC.skills],
    tools: CERTIFICATION_04_SPEC.tools.map((t) => ({ ...t })),
    caseStudies: CERTIFICATION_04_SPEC.caseStudies,
    projects: CERTIFICATION_04_SPEC.projects,
    outcome: CERTIFICATION_04_SPEC.outcome,
  };
}
