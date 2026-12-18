/**
 * Resume Studio source data.
 *
 * Projects and certificates come from src/data/portfolio.ts, so a project added to the portfolio
 * appears here automatically (ranked per role by its stack). Each role template picks its top 3 and
 * may reword their bullets to fit on one line.
 *
 * AI Engineer is the master resume (latex resume/Pandurang_resume_dec.pdf) as written. Every other
 * role keeps all of the master resume's skills and adds role keywords. Skills you have not used yet
 * go under "Currently Learning", which still counts for ATS keyword matching; rename the label in
 * the studio if you prefer.
 *
 * Keep bullets on one line: the studio preview flags any that wrap. Inline **bold** is supported.
 */
import { certificates as portfolioCertificates, projects as portfolioProjects } from "../data/portfolio";

export const contact = {
  name: "Pandurang Chavan",
  location: "Pune, Maharashtra",
  email: "pandurangchavan809@gmail.com",
  phone: "+91 87888 44632",
  links: [
    { label: "linkedin.com", url: "https://www.linkedin.com/in/pandurang-chavan-7507b1325/" },
    { label: "github.com/pandurangchavan809", url: "https://github.com/pandurangchavan809" },
    { label: "LeetCode", url: "https://leetcode.com/u/Pandurang_0188/" },
  ],
};

export const education = {
  degree: "B.E. in Artificial Intelligence",
  school: "Dr. D. Y. Patil Institute of Technology, Pune",
  period: "July 2023 – June 2027",
  cgpa: "8.19 / 10",
};

export const job = {
  title: "AI Intern",
  company: "Visteon Corporation India",
  period: "June 22, 2026 – Dec 22, 2026",
  location: "Pune, Maharashtra",
};

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Every portfolio project, keyed by a slug of its name. */
export const projectInfo: Record<string, { name: string; stack: string; url: string; points: string[] }> = Object.fromEntries(
  portfolioProjects.map((p) => [slug(p.name), { name: p.name, stack: p.stack.join(", "), url: p.live ?? p.code, points: p.points }]),
);

const RAGDOCS = "ragdocs-ai";
const DATAPILOT = "datapilot-ai";
const RESEARCHOPS = "researchops-agent";
const ARISE = "arise";
const ECON = "global-economic-intelligence-platform";

export type DraftProject = { id: string; include: boolean; stack: string; linkLabel: string; bullets: string };

/** Everything about one resume that the studio lets you edit. Lists are one item per line. */
export type Draft = {
  headline: string;
  showHeadline: boolean;
  showPhone: boolean;
  compact: boolean;
  summary: string;
  /** One "Label: item, item" per line. */
  skills: string;
  experience: string;
  /** Order matters: projects print in this order. */
  projects: DraftProject[];
  /** Certificate picks, laid out like the master resume: bullet 1, bullet 2, bullet 3 = [2] & [3]. */
  certSlots: [string, string, string, string];
  achievements: string;
};

/** Shorter resume labels for certificates whose portfolio title or issuer is long. */
const CERT_LABELS: Record<string, string> = {
  "Machine Learning Specialization": "Machine Learning Specialization — DeepLearning.AI",
  "AI Fundamentals with IBM SkillsBuild": "Artificial Intelligence Fundamentals — IBM",
  "AI For Everyone": "AI For Everyone — DeepLearning.AI",
};

/** Every portfolio certificate, as it prints on the resume. New portfolio certificates appear here automatically. */
export const CERT_OPTIONS: string[] = portfolioCertificates.map((c) => CERT_LABELS[c.title] ?? `${c.title} — ${c.issuer}`);

const cert = (start: string) => {
  const found = CERT_OPTIONS.find((o) => o.startsWith(start));
  if (!found) throw new Error(`No portfolio certificate starts with "${start}"`);
  return found;
};

const C = {
  awsEducate: cert("AWS Educate Machine Learning Foundations"),
  awsPractitioner: cert("AWS AI Practitioner Challenge"),
  mlSpec: cert("Machine Learning Specialization"),
  ibm: cert("Artificial Intelligence Fundamentals"),
  genAiAws: cert("Introducing Generative AI with AWS"),
  dataScience: cert("Data Science Essentials with Python"),
};

export type RoleId = "ai" | "ml" | "ds" | "swe" | "backend" | "devops";

const lines = (...items: string[]) => items.join("\n");

const urlLabel = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/** Words that make a project relevant to each role, for ranking projects no template lists. */
const ROLE_KEYWORDS: Record<RoleId, string[]> = {
  ai: ["langgraph", "langchain", "rag", "openai", "gemini", "llm", "agent", "nebius", "tavily", "embedding"],
  ml: ["pytorch", "tensorflow", "scikit", "model", "embedding", "rag", "langchain", "chromadb", "faiss", "llm"],
  ds: ["sql", "mysql", "pandas", "numpy", "analytics", "data", "dashboard", "gemini", "visualization"],
  swe: ["react", "fastapi", "flask", "api", "sdk", "typescript", "node", "docker", "sql"],
  backend: ["fastapi", "flask", "pydantic", "sql", "sqlite", "api", "docker", "redis", "postgres"],
  devops: ["docker", "kubernetes", "aws", "ci", "nginx", "terraform", "deploy", "linux", "fastapi"],
};

function relevance(id: string, role: RoleId) {
  const p = projectInfo[id];
  const text = `${p.name} ${p.stack} ${p.points.join(" ")}`.toLowerCase();
  return ROLE_KEYWORDS[role].filter((k) => text.includes(k)).length;
}

type Override = { bullets?: string[]; stack?: string; linkLabel?: string };

/** Builds the project list: the role's picks first (included), then every other project by relevance. */
function pickProjects(role: RoleId, top: [string, Override][]): DraftProject[] {
  const chosen = new Map(top);
  const rest = Object.keys(projectInfo)
    .filter((id) => !chosen.has(id))
    .sort((a, b) => relevance(b, role) - relevance(a, role));
  return [...top.map(([id]) => id), ...rest]
    .filter((id) => projectInfo[id])
    .map((id) => {
      const o = chosen.get(id) ?? {};
      const p = projectInfo[id];
      return {
        id,
        include: chosen.has(id),
        stack: o.stack ?? p.stack,
        linkLabel: o.linkLabel ?? urlLabel(p.url),
        bullets: lines(...(o.bullets ?? p.points)),
      };
    });
}

/** Brings a saved draft up to date: new portfolio projects, and fields added since it was saved. */
export function withNewProjects(draft: Draft, role: RoleId): Draft {
  const known = new Set(draft.projects.map((p) => p.id));
  const fresh = pickProjects(role, []).filter((p) => !known.has(p.id));
  const kept = draft.projects.filter((p) => projectInfo[p.id]);
  const projects = fresh.length || kept.length !== draft.projects.length ? [...kept, ...fresh] : draft.projects;
  const certSlots = draft.certSlots ?? roles[role].draft.certSlots;
  return projects === draft.projects && certSlots === draft.certSlots ? draft : { ...draft, projects, certSlots };
}

// ---------- Shared wording (master resume) ----------

const MASTER_EXPERIENCE = [
  "Developing enterprise Agentic RAG solutions for document intelligence and knowledge retrieval.",
  "Built configurable LLM, embedding, reranking, and Qdrant-based ingestion/retrieval pipelines with HITL validation.",
  "Implemented intent-aware routing, scope detection, query rewriting, text/image tool selection, and session memory.",
  "Deployed and tested LLMs on NVIDIA DGX Spark for local inference, and developed reusable AI microservices.",
];

const B = {
  ragdocs: [
    "Built a RAG-based document assistant with source citations, multi-document search, and persistent chat memory.",
    "Implemented semantic retrieval with Gemini embeddings, ChromaDB, MMR, and page-aware chunking.",
    "Integrated 4 LLMs with automatic fallback, token streaming (SSE), and JWT with React frontend and Flask backend.",
  ],
  datapilot: [
    "Engineered an agentic NL2SQL workflow in LangGraph with conditional routing and self-correcting SQL loops.",
    "Built multi-provider LLM routing across OpenAI, Gemini, and Nebius with fallback and SSE streaming.",
    "Implemented AI guardrails using SQL parsing, read-only database sessions, JWT auth, and rate limiting.",
  ],
  researchops: [
    "Engineered LangGraph agent orchestration with state management, structured function calling, and multi-LLM fallback, automating query planning, source ranking, evidence extraction, and claim verification.",
    "Built AI guardrails for hallucination and prompt injection, with chat history, JWT auth, and on-demand PDF reports.",
  ],
};

// Same in every role, as on the master resume (the second bullet may wrap, like the original).
const ACHIEVEMENTS = lines(
  "Campus Ambassador — **Entrepreneurship Development Cell, IIT Delhi** (2023 – 2024)",
  "**Autodesk Pune Open House 2026** — Selected among 50+ students across 20+ colleges for developer interactions, mock interviews, and industry networking.",
);

export const roles: Record<RoleId, { label: string; note?: string; draft: Draft }> = {
  // The master resume, unchanged apart from the "Ngnix" typo and CI/CD spacing.
  ai: {
    label: "AI Engineer",
    draft: {
      headline: "AI Engineer | Generative AI, RAG & Agentic AI",
      showHeadline: false,
      showPhone: false,
      compact: false,
      summary:
        "Artificial Intelligence and Data Science student with hands-on experience in Enterprise AI, Machine Learning, Generative AI, and AI backend development. Currently working as an AI Intern at Visteon, contributing to AI-powered document intelligence & secure enterprise AI solutions for the automotive domain. Proficient in Python, SQL, FastAPI, RAG, vector databases, and LLM applications. Passionate about Applied AI, Agentic AI, and advancing intelligent AI through research and innovation.",
      skills: lines(
        "Languages: Python, SQL, C++",
        "Frameworks & Backend: FastAPI, Flask, Pydantic, REST APIs, API Integration, Microservices, React (Basic)",
        "AI/ML Libraries: Scikit-learn, TensorFlow, Keras, Pandas, NumPy, Matplotlib, PyTorch (Basic)",
        "Generative AI: LLMs, Transformers, RAG, LangChain, Embeddings, Reranking, Prompt Engineering, RAG Evaluation",
        "Agentic AI: LangGraph, Tool/Function Calling, Agent Orchestration, State & Memory, HITL, AI Guardrails",
        "Databases & Vector Stores: MySQL, MongoDB, Qdrant, ChromaDB, FAISS",
        "Tools & Cloud: Git, GitHub, Docker, CI/CD Pipelines (Basics), Nginx, AWS (EC2, S3, Lambda)",
        "Core Concepts & Techniques: ML, DL, NLP, Fine-tuning (Basic), Model Deployment, DSA, OOP",
      ),
      experience: lines(...MASTER_EXPERIENCE),
      projects: pickProjects("ai", [
        [RAGDOCS, { bullets: B.ragdocs, stack: "LangChain, Flask, OpenAI API, Gemini, ChromaDB, MySQL, React", linkLabel: "rag-docs-ai.vercel.app" }],
        [DATAPILOT, { bullets: B.datapilot, stack: "LangGraph, FastAPI, OpenAI, Nebius, React, SQL, SQlite DB", linkLabel: "DataPilot AI" }],
        [RESEARCHOPS, { bullets: B.researchops, stack: "LangGraph, Langchain, FastAPI, Pydantic, Tavily, OpenAI, Nebius, React", linkLabel: "ResearchOps" }],
      ]),
      certSlots: [C.awsEducate, C.awsPractitioner, C.mlSpec, C.ibm],
      achievements: ACHIEVEMENTS,
    },
  },

  ml: {
    label: "ML Engineer",
    draft: {
      headline: "Machine Learning Engineer | LLMs, Deep Learning & Model Deployment",
      showHeadline: true,
      showPhone: true,
      compact: false,
      summary:
        "AI and Data Science student building and deploying machine learning and LLM systems end to end, from embedding and ingestion pipelines to retrieval, reranking, evaluation, and model serving. AI Intern at Visteon, deploying LLMs for local inference on NVIDIA DGX Spark. Skilled in Python, PyTorch, TensorFlow, Scikit-learn, FastAPI, and vector databases.",
      skills: lines(
        "Languages & Databases: Python, SQL, C++, MySQL, MongoDB, Qdrant, ChromaDB, FAISS, DSA, OOP",
        "ML/DL Libraries: Scikit-learn, TensorFlow, Keras, PyTorch (Basic), Pandas, NumPy, Matplotlib",
        "Machine Learning: Supervised & Unsupervised Learning, Regression, Classification, Clustering, Neural Networks",
        "Deep Learning & NLP: ML, DL, NLP, Transformers, Embeddings, Fine-tuning (Basic), Model Evaluation",
        "Generative AI: LLMs, RAG, LangChain, Reranking, Prompt Engineering, RAG Evaluation",
        "Agentic AI: LangGraph, Tool/Function Calling, Agent Orchestration, State & Memory, HITL, AI Guardrails",
        "MLOps & Cloud: Model Deployment, Docker, CI/CD Pipelines (Basics), Nginx, AWS (EC2, S3, Lambda), Git, GitHub",
        "Serving & Backend: FastAPI, Flask, Pydantic, REST APIs, API Integration, Microservices, React (Basic)",
        "Currently Learning: Hugging Face, MLflow, Kubernetes, Apache Spark, Airflow, Model Monitoring",
      ),
      experience: lines(
        "Built configurable LLM, embedding, reranking, and Qdrant-based ingestion/retrieval pipelines with HITL validation.",
        "Deployed and tested LLMs on NVIDIA DGX Spark for local inference, and developed reusable AI microservices.",
        "Implemented intent-aware routing, scope detection, query rewriting, text/image tool selection, and session memory.",
        "Developing enterprise Agentic RAG solutions for document intelligence and knowledge retrieval.",
      ),
      projects: pickProjects("ml", [
        [
          RAGDOCS,
          {
            bullets: [
              "Implemented semantic retrieval with Gemini embeddings, ChromaDB, MMR, and page-aware chunking.",
              "Built a RAG-based document assistant with source citations, multi-document search, and chat memory.",
            ],
          },
        ],
        [
          RESEARCHOPS,
          {
            stack: "LangGraph, LangChain, FastAPI, Pydantic, Tavily, OpenAI",
            bullets: [
              "Engineered LangGraph orchestration with state management, function calling, and multi-LLM fallback.",
              "Automated query planning, source ranking, evidence extraction, and claim verification with guardrails.",
            ],
          },
        ],
        [DATAPILOT, { bullets: B.datapilot }],
      ]),
      certSlots: [C.mlSpec, C.awsEducate, C.awsPractitioner, C.genAiAws],
      achievements: ACHIEVEMENTS,
    },
  },

  ds: {
    label: "Data Scientist",
    draft: {
      headline: "Data Scientist | Machine Learning, SQL & Data Analytics",
      showHeadline: true,
      showPhone: true,
      compact: false,
      summary:
        "AI and Data Science student with hands-on experience in data analysis, machine learning, SQL, and AI-driven analytics. Built an analytics platform over 193+ country-level datasets and an agentic natural-language-to-SQL assistant. AI Intern at Visteon. Skilled in Python, SQL, Pandas, NumPy, Scikit-learn, TensorFlow, and data visualization.",
      skills: lines(
        "Languages & Databases: Python, SQL, C++, MySQL, SQLite, MongoDB, Qdrant, ChromaDB, FAISS",
        "Data Analysis: Pandas, NumPy, Matplotlib, EDA, Data Cleaning, Data Visualization, Data Pipelines, ETL",
        "Machine Learning: Scikit-learn, Regression, Classification, Clustering, Feature Engineering, Model Evaluation",
        "AI/ML Libraries: TensorFlow, Keras, PyTorch (Basic), Transformers, ML, DL, NLP, Fine-tuning (Basic)",
        "Generative AI: LLMs, RAG, LangChain, Embeddings, Reranking, Prompt Engineering, RAG Evaluation, NL2SQL",
        "Agentic AI: LangGraph, Tool/Function Calling, Agent Orchestration, State & Memory, HITL, AI Guardrails",
        "Backend & Core: FastAPI, Flask, Pydantic, REST APIs, API Integration, Microservices, React (Basic), DSA, OOP",
        "Cloud & Tools: Git, GitHub, Docker, CI/CD Pipelines (Basics), Nginx, AWS (EC2, S3, Lambda), Model Deployment",
        "Currently Learning: Statistics, A/B Testing, Power BI, Tableau, Apache Spark",
      ),
      experience: lines(...MASTER_EXPERIENCE),
      projects: pickProjects("ds", [
        [
          ECON,
          {
            stack: "React, Flask, MySQL, Gemini API",
            bullets: [
              "Built an economic analytics platform covering 193+ countries with real-time macroeconomic insights.",
              "Integrated IMF, World Bank, and CountryLayer APIs with optimized MySQL data pipelines.",
              "Used Gemini API for trend analysis, economic summarization, and AI-generated insights.",
            ],
          },
        ],
        [DATAPILOT, { bullets: B.datapilot.slice(0, 2) }],
        [
          RAGDOCS,
          {
            bullets: [
              "Built a RAG-based document assistant with source citations, multi-document search, and chat memory.",
              "Implemented semantic retrieval with Gemini embeddings, ChromaDB, MMR, and page-aware chunking.",
            ],
          },
        ],
      ]),
      certSlots: [C.mlSpec, C.dataScience, C.awsEducate, C.ibm],
      achievements: ACHIEVEMENTS,
    },
  },

  swe: {
    label: "Software Engineer",
    draft: {
      headline: "Software Engineer | Python, Backend & Full-Stack Development",
      showHeadline: true,
      showPhone: true,
      compact: false,
      summary:
        "AI and Data Science student and software engineer building full-stack and backend applications with Python, FastAPI, Flask, React, and SQL. AI Intern at Visteon, developing reusable microservices and retrieval pipelines. Strong foundation in data structures and algorithms, OOP, REST API design, authentication, and Git workflows.",
      skills: lines(
        "Languages & Frontend: Python, SQL, C++, JavaScript, React (Basic), HTML, CSS, Tailwind CSS",
        "Backend: FastAPI, Flask, Pydantic, REST APIs, API Integration, Microservices, JWT Auth, SSE Streaming",
        "Databases & Vector Stores: MySQL, SQLite, MongoDB, Qdrant, ChromaDB, FAISS",
        "Tools & Cloud: Git, GitHub, Docker, CI/CD Pipelines (Basics), Nginx, AWS (EC2, S3, Lambda), Linux",
        "Core CS: Data Structures & Algorithms (DSA), OOP, System Design, Debugging, Model Deployment",
        "Generative AI: LLMs, Transformers, RAG, LangChain, Embeddings, Reranking, Prompt Engineering, RAG Evaluation",
        "Agentic AI: LangGraph, Tool/Function Calling, Agent Orchestration, State & Memory, HITL, AI Guardrails",
        "AI/ML: ML, DL, NLP, Scikit-learn, TensorFlow, Keras, Pandas, NumPy, Matplotlib, PyTorch (Basic), Fine-tuning (Basic)",
        "Currently Learning: TypeScript, Node.js, PostgreSQL, Redis, Unit Testing, Kubernetes",
      ),
      experience: lines(
        "Developed reusable AI microservices and Qdrant-based ingestion/retrieval pipelines with HITL validation.",
        "Implemented intent-aware routing, scope detection, query rewriting, text/image tool selection, and session memory.",
        "Developing enterprise Agentic RAG solutions for document intelligence and knowledge retrieval.",
        "Deployed and tested LLMs on NVIDIA DGX Spark for local inference.",
      ),
      projects: pickProjects("swe", [
        [
          RAGDOCS,
          {
            bullets: [
              "Built a full-stack document assistant with a React frontend and Flask backend, with source citations.",
              "Integrated 4 LLMs with automatic fallback, token streaming (SSE), and JWT authentication.",
              "Implemented semantic retrieval with Gemini embeddings, ChromaDB, MMR, and page-aware chunking.",
            ],
          },
        ],
        [DATAPILOT, { bullets: B.datapilot.slice(0, 2) }],
        [
          ARISE,
          {
            stack: "Python, FastAPI, SQLite FTS5, React, Tailwind CSS, Docker",
            bullets: [
              "Built a FastAPI service to store, recall, update, and forget memories for AI agents.",
              "Used SQLite FTS5 for local persistence and full-text search, and shipped a Python SDK.",
            ],
          },
        ],
      ]),
      certSlots: [C.awsPractitioner, C.mlSpec, C.awsEducate, C.genAiAws],
      achievements: ACHIEVEMENTS,
    },
  },

  backend: {
    label: "Backend Engineer",
    draft: {
      headline: "Backend Engineer | Python, FastAPI, REST APIs & Microservices",
      showHeadline: true,
      showPhone: true,
      compact: false,
      summary:
        "AI and Data Science student designing backend services and REST APIs with Python, FastAPI, Flask, and Pydantic. AI Intern at Visteon, building reusable AI microservices and Qdrant-based retrieval pipelines. Experienced with JWT auth, rate limiting, SSE streaming, provider fallback, and relational, document, and vector databases.",
      skills: lines(
        "Languages: Python, SQL, C++",
        "Backend: FastAPI, Flask, Pydantic, REST APIs, API Integration, Microservices, JWT Auth, Rate Limiting, SSE",
        "Databases & Vector Stores: MySQL, SQLite (FTS5), MongoDB, Qdrant, ChromaDB, FAISS",
        "DevOps & Cloud: Docker, Git, GitHub, CI/CD Pipelines (Basics), Nginx, AWS (EC2, S3, Lambda), Linux",
        "Core & Other: DSA, OOP, System Design, API Security, React (Basic), Fine-tuning (Basic), Model Deployment",
        "Generative AI: LLMs, Transformers, RAG, LangChain, Embeddings, Reranking, Prompt Engineering, RAG Evaluation",
        "Agentic AI: LangGraph, Tool/Function Calling, Agent Orchestration, State & Memory, HITL, AI Guardrails",
        "AI/ML: ML, DL, NLP, Scikit-learn, TensorFlow, Keras, Pandas, NumPy, Matplotlib, PyTorch (Basic)",
        "Currently Learning: PostgreSQL, Redis, Caching, Kafka, Kubernetes, gRPC, Unit Testing",
      ),
      experience: lines(
        "Developed reusable AI microservices and Qdrant-based ingestion/retrieval pipelines with HITL validation.",
        "Built configurable LLM, embedding, and reranking services behind a single configurable pipeline.",
        "Implemented intent-aware routing, scope detection, query rewriting, text/image tool selection, and session memory.",
        "Deployed and tested LLMs on NVIDIA DGX Spark for local inference.",
      ),
      projects: pickProjects("backend", [
        [
          ARISE,
          {
            stack: "Python, FastAPI, SQLite FTS5, Docker, React",
            bullets: [
              "Built a FastAPI service with endpoints to store, recall, update, and forget memories for AI agents.",
              "Used SQLite FTS5 for persistence and full-text search, with conflict resolution and a context budget.",
            ],
          },
        ],
        [
          DATAPILOT,
          {
            bullets: [
              "Built a FastAPI backend for an agentic NL2SQL workflow in LangGraph with self-correcting SQL loops.",
              "Secured the API with SQL parsing, read-only database sessions, JWT auth, and rate limiting.",
              "Built multi-provider LLM routing across OpenAI, Gemini, and Nebius with fallback and SSE streaming.",
            ],
          },
        ],
        [
          RESEARCHOPS,
          {
            stack: "FastAPI, Pydantic, LangGraph, LangChain, Tavily, OpenAI",
            bullets: [
              "Built a FastAPI and Pydantic backend with typed schemas, JWT auth, chat history, and PDF reports.",
              "Orchestrated LangGraph agents with state management, function calling, and multi-LLM fallback.",
            ],
          },
        ],
      ]),
      certSlots: [C.awsPractitioner, C.awsEducate, C.mlSpec, C.genAiAws],
      achievements: ACHIEVEMENTS,
    },
  },

  devops: {
    label: "DevOps Engineer",
    note: "Your DevOps experience is still basic (Docker, CI/CD basics, Nginx, AWS). One real CI/CD or cloud deployment project would strengthen this version a lot.",
    draft: {
      headline: "DevOps Engineer | Docker, CI/CD, AWS & Linux",
      showHeadline: true,
      showPhone: true,
      compact: false,
      summary:
        "AI and Data Science student building, containerizing, and deploying Python services and AI applications. AI Intern at Visteon, developing reusable microservices, deploying LLMs on NVIDIA DGX Spark, and maintaining Git repositories. Working knowledge of Docker, CI/CD pipelines, Nginx, Linux, and AWS (EC2, S3, Lambda).",
      skills: lines(
        "DevOps & Cloud: Docker, CI/CD Pipelines (Basics), Nginx, AWS (EC2, S3, Lambda), Vercel, Linux",
        "Languages & Tools: Python, SQL, C++, Git, GitHub, DSA, OOP",
        "Services & APIs: FastAPI, Flask, Pydantic, REST APIs, API Integration, Microservices, React (Basic)",
        "Security: JWT Authentication, Rate Limiting, Read-only Database Sessions, AI Guardrails",
        "Databases & Vector Stores: MySQL, SQLite, MongoDB, Qdrant, ChromaDB, FAISS",
        "AI Systems: LLMs, Transformers, RAG, LangChain, Embeddings, Reranking, Prompt Engineering, RAG Evaluation",
        "Agentic AI: LangGraph, Tool/Function Calling, Agent Orchestration, State & Memory, HITL, Model Deployment",
        "AI/ML: ML, DL, NLP, Scikit-learn, TensorFlow, Keras, Pandas, NumPy, Matplotlib, PyTorch (Basic), Fine-tuning (Basic)",
        "Currently Learning: Kubernetes, Terraform, GitHub Actions, Jenkins, Bash, Prometheus, Grafana",
      ),
      experience: lines(
        "Deployed and tested LLMs on NVIDIA DGX Spark for local inference, and developed reusable AI microservices.",
        "Maintained Git repositories for enterprise Agentic RAG solutions for document intelligence.",
        "Built configurable LLM, embedding, reranking, and Qdrant-based ingestion/retrieval pipelines with HITL validation.",
        "Implemented intent-aware routing, scope detection, query rewriting, and session memory.",
      ),
      projects: pickProjects("devops", [
        [
          ARISE,
          {
            stack: "Docker, Python, FastAPI, SQLite FTS5, React",
            bullets: [
              "Containerized a FastAPI and SQLite FTS5 memory service for AI agents with Docker.",
              "Shipped a Python SDK and a React interface for inspecting stored memories.",
            ],
          },
        ],
        [
          DATAPILOT,
          {
            bullets: [
              "Deployed an agentic NL2SQL app with a FastAPI backend and a React frontend live on Vercel.",
              "Secured the service with SQL parsing, read-only database sessions, JWT auth, and rate limiting.",
              "Added multi-provider LLM routing with automatic fallback for resilience to provider outages.",
            ],
          },
        ],
        [
          RAGDOCS,
          {
            bullets: [
              "Deployed a RAG document assistant with a React frontend, Flask backend, JWT auth, and MySQL.",
              "Integrated 4 LLMs with automatic fallback and token streaming (SSE).",
            ],
          },
        ],
      ]),
      certSlots: [C.awsPractitioner, C.awsEducate, C.genAiAws, C.mlSpec],
      achievements: ACHIEVEMENTS,
    },
  },
};

export const ROLE_IDS = Object.keys(roles) as RoleId[];
