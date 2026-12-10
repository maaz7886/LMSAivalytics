import { CertificateItem, CurriculumModule } from '@/types';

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

function isModuleCompleted(
  mod: CurriculumModule | undefined,
  isLessonCompleted: (lessonId: string) => boolean
): boolean {
  return Boolean(mod && mod.submodules.length > 0 && mod.submodules.every((s) => isLessonCompleted(s.id)));
}

/**
 * Builds the 4 live program certificates derived from the learner's completed curriculum modules.
 */
export function buildStudentCertificates(params: {
  modules: CurriculumModule[];
  isLessonCompleted: (lessonId: string) => boolean;
  userId?: string;
}): CertificateItem[] {
  const { modules, isLessonCompleted, userId } = params;
  const mod1Completed = isModuleCompleted(modules[0], isLessonCompleted);
  const mod2Completed = isModuleCompleted(modules[1], isLessonCompleted);
  const mod3Completed = isModuleCompleted(modules[2], isLessonCompleted);
  const allCoreCompleted = Boolean(mod1Completed && mod2Completed && mod3Completed);

  const studentSuffix = userId ? userId.slice(0, 4).toUpperCase() : 'STD';

  return [
    {
      id: 'cert_1',
      title: 'AI Foundations Certified',
      issueDate: mod1Completed ? 'Recently Issued' : 'Target: Month 1',
      credentialId: mod1Completed
        ? `AIV-CERT-2026-FND-${studentSuffix}`
        : 'AIV-CERT-2026-FND-PENDING',
      status: mod1Completed ? 'Issued' : 'Pending',
      grade: mod1Completed ? '100% (Distinction)' : 'In Progress',
      program: 'AI-Native Project Management Program',
      issuer: 'AIvalytics Senate & Curriculum Board',
      description:
        'Verified mastery in modern LLM reasoning, tokens, context windows, CTID & CO-STAR frameworks, SOP engineering, and single-agent architecture.',
      skills: ['Context Engineering', 'CTID Framework', 'SOP Engineering', 'AI Builder Stack', 'Agent Architecture'],
    },
    {
      id: 'cert_2',
      title: 'AI Agents & Orchestration Certified',
      issueDate: mod2Completed ? 'Recently Issued' : 'Target: Month 2',
      credentialId: mod2Completed
        ? `AIV-CERT-2026-AGN-${studentSuffix}`
        : 'AIV-CERT-2026-AGN-PENDING',
      status: mod2Completed ? 'Issued' : 'Pending',
      grade: mod2Completed ? '100% (Distinction)' : 'In Progress',
      program: 'AI-Native Project Management Program',
      issuer: 'AIvalytics Senate & Curriculum Board',
      description:
        'Design and deployment of multi-agent business automation topologies, webhook error boundaries, n8n production workflows, and enterprise RAG pipelines.',
      skills: ['Multi-Agent Systems', 'n8n Orchestration', 'RAG Architecture', 'Webhooks', 'Memory Systems'],
    },
    {
      id: 'cert_3',
      title: 'AI-Native Project Management Certified (Executive Capstone)',
      issueDate: mod3Completed ? 'Recently Issued' : 'Target: Month 3',
      credentialId: mod3Completed
        ? `AIV-CERT-2026-NPM-${studentSuffix}`
        : 'AIV-CERT-2026-NPM-PENDING',
      status: mod3Completed ? 'Issued' : 'Pending',
      grade: mod3Completed ? '100% (Distinction)' : 'In Progress',
      program: 'AI-Native Project Management Program',
      issuer: 'AIvalytics Senate & Curriculum Board',
      description:
        'Execution leadership, Tiered Autonomy Framework, Narrow-First Playbook, LLM-as-a-Judge validation, and live defense of production AI-native project.',
      skills: ['Tiered Autonomy', 'Narrow-First Playbook', 'LLM-as-a-Judge', 'Delivery Governance', 'GTM Execution'],
    },
    buildCertification04Item({
      issued: allCoreCompleted,
      credentialId: allCoreCompleted
        ? `AIV-CERT-2026-PM-${studentSuffix}`
        : 'AIV-CERT-2026-PM-PENDING',
      issueDate: allCoreCompleted ? 'Recently Issued' : 'Target: Graduation',
      grade: allCoreCompleted ? '100% (Distinction)' : 'In Progress',
    }),
  ];
}
