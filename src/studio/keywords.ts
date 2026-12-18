/**
 * Keywords an ATS commonly screens for. The first spelling is what is shown; the rest are aliases
 * that count as the same skill. Only terms found in the job description are scored.
 */
const TERMS: string[][] = [
  // Languages
  ["Python"], ["SQL"], ["C++", "cpp"], ["Java"], ["JavaScript", "JS"], ["TypeScript", "TS"], ["Golang", "Go language"], ["Rust"], ["Scala"], ["Bash", "Shell scripting"],
  // AI / ML
  ["Machine Learning", "ML"], ["Deep Learning", "DL"], ["NLP", "Natural Language Processing"], ["Computer Vision", "OpenCV"],
  ["LLM", "LLMs", "Large Language Models", "Large Language Model"], ["Generative AI", "GenAI", "Gen AI"], ["RAG", "Retrieval-Augmented Generation", "Retrieval Augmented Generation"],
  ["Agentic AI", "AI Agents", "AI Agent", "multi-agent"], ["LangChain"], ["LangGraph"], ["LlamaIndex"], ["Prompt Engineering"], ["Fine-tuning", "Fine tuning", "finetuning", "LoRA", "PEFT"],
  ["Transformers", "Transformer"], ["Hugging Face", "HuggingFace"], ["Embeddings", "Embedding"], ["Reranking", "Re-ranking", "reranker"], ["Vector Database", "Vector Databases", "Vector DB", "Vector Store", "Vector Stores"],
  ["Function Calling", "Tool Calling", "Tool/Function Calling"], ["Guardrails", "AI Guardrails"], ["LLM Evaluation", "RAG Evaluation", "evals"],
  ["OpenAI"], ["Gemini"], ["TensorFlow"], ["Keras"], ["PyTorch"], ["Scikit-learn", "sklearn", "scikit learn"], ["XGBoost"], ["Pandas"], ["NumPy"], ["Matplotlib"], ["Seaborn"], ["Tableau"], ["Power BI", "PowerBI"],
  ["Statistics", "Statistical"], ["A/B Testing", "AB testing", "experimentation"], ["Feature Engineering"], ["Data Analysis", "Data Analytics", "analytics"], ["Data Visualization", "visualization", "dashboards"],
  ["Data Pipelines", "Data Pipeline", "ETL", "ELT"], ["Spark", "PySpark", "Apache Spark"], ["Airflow"], ["MLOps"], ["MLflow"], ["Model Deployment", "model serving", "inference"],
  // Backend / web
  ["FastAPI"], ["Flask"], ["Django"], ["Node.js", "NodeJS"], ["Express.js", "ExpressJS"], ["Spring Boot"], ["React", "React.js", "ReactJS"], ["Next.js", "NextJS"], ["Pydantic"],
  ["REST APIs", "REST API", "RESTful", "REST"], ["GraphQL"], ["gRPC"], ["Microservices", "Microservice"], ["API Integration", "API Design"], ["WebSockets", "WebSocket", "SSE", "Streaming"],
  ["Authentication", "JWT", "OAuth", "Auth"], ["Rate Limiting"], ["Caching", "Redis"], ["Kafka"], ["RabbitMQ", "message queue", "message queues"], ["Celery"],
  // Data stores
  ["MySQL"], ["PostgreSQL", "Postgres"], ["MongoDB"], ["SQLite"], ["NoSQL"], ["Qdrant"], ["ChromaDB", "Chroma"], ["FAISS"], ["Pinecone"], ["Elasticsearch"],
  // DevOps / cloud
  ["Docker", "containers", "containerization"], ["Kubernetes", "K8s"], ["CI/CD", "CI CD", "continuous integration", "continuous deployment", "GitHub Actions", "Jenkins"], ["Terraform", "Infrastructure as Code", "IaC"], ["Ansible"],
  ["AWS", "Amazon Web Services"], ["EC2"], ["S3"], ["Lambda"], ["Azure"], ["GCP", "Google Cloud"], ["Linux", "Unix"], ["Nginx"], ["Monitoring", "Prometheus", "Grafana", "observability"], ["Git", "GitHub", "version control"],
  // Fundamentals
  ["Data Structures", "DSA", "Algorithms"], ["OOP", "Object-Oriented", "Object Oriented"], ["System Design"], ["Unit Testing", "Testing", "pytest"], ["Agile", "Scrum"],
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");

const COMPILED = TERMS.map(([label, ...aliases]) => ({
  label,
  // Word edges that also work for C++, CI/CD, and Node.js. Short all-caps aliases stay case-sensitive
  // so that "TS" and "ML" do not match ordinary words.
  patterns: [label, ...aliases].map((alias) =>
    new RegExp(`(?<![A-Za-z0-9+#])${escape(alias)}(?![A-Za-z0-9+#])`, alias.length <= 2 ? "" : "i"),
  ),
}));

export type Match = { label: string; inResume: boolean };

export function matchKeywords(jobDescription: string, resume: string): Match[] {
  if (!jobDescription.trim()) return [];
  return COMPILED.filter((t) => t.patterns.some((p) => p.test(jobDescription))).map((t) => ({
    label: t.label,
    inResume: t.patterns.some((p) => p.test(resume)),
  }));
}
