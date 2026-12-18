import type { Application, ResumeVersion } from "./model";

/** Starting resume library: the Resume Studio versions. Upload each one's PDF in the Resumes tab. */
export const SEED_RESUMES: ResumeVersion[] = [
  {
    id: "resume-ai",
    name: "AI Engineer Resume",
    version: "v1 (Dec 2026)",
    targetRole: "AI Engineer / Agentic AI Engineer",
    skills: "RAG, LangGraph, agent orchestration, Qdrant, FastAPI, guardrails",
    notes: "Master resume (Pandurang_resume_dec.pdf). Used for the US AI startup outreach.",
    uploadedAt: "2026-12-17",
    fileName: "",
  },
  ...(
    [
      ["ml", "ML Engineer Resume", "Machine Learning Engineer", "Model deployment, retrieval, embeddings, PyTorch, TensorFlow"],
      ["ds", "Data Scientist Resume", "Data Scientist", "Pandas, SQL, ML, analytics, data pipelines"],
      ["swe", "Software Engineer Resume", "Software Engineer", "Python, FastAPI, React, DSA, full-stack"],
      ["backend", "Backend Engineer Resume", "Backend Engineer", "FastAPI, REST APIs, microservices, auth, databases"],
      ["devops", "DevOps Engineer Resume", "DevOps Engineer", "Docker, CI/CD, AWS, Nginx, deployments"],
    ] as const
  ).map(([id, name, targetRole, skills]) => ({
    id: `resume-${id}`,
    name,
    version: "v1 (Dec 2026)",
    targetRole,
    skills,
    notes: "Generated in Resume Studio.",
    uploadedAt: "2026-12-19",
    fileName: "",
  })),
];

/**
 * Your application history lives in seed.private.json, which is gitignored. It is only read by
 * `npm run dev` on your laptop, never built into the public site: move it to the live site with
 * Backup / Restore.
 */
export async function loadPrivateSeed(): Promise<Application[]> {
  if (!import.meta.env.DEV) return [];
  const files = import.meta.glob<{ default: Application[] }>("./seed.private.json");
  const load = Object.values(files)[0];
  return load ? (await load()).default : [];
}
