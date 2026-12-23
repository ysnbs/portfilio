// ============================================================
//  PORTFOLIO DATA: edit this file to update the whole site.
//  Anything marked TODO is a placeholder for you to fill in.
// ============================================================
window.PORTFOLIO = {
  name: "Mohamed Yassine Ben Slama",
  shortName: "Yassine",
  headline: "Software Engineer · Data Analyst · AI, Machine Learning & MLOps Specialist",
  roles: ["AI Engineer", "Generative AI Engineer", "MLOps Engineer", "Azure ML Practitioner", "Data Analyst", "Software Engineer"],
  location: "Tunis, Tunisia",
  school: "INSAT (National Institute of Applied Science and Technology)", // TODO: add degree and expected graduation year
  avatar: "assets/avatar.jpg",
  cv: "assets/cv.pdf", // TODO: drop your CV here as assets/cv.pdf
  bio: [
    "MLOps, AI, and Software Engineer. I build RAG assistants, LLM apps and ML models, plus the pipelines that test, monitor and retrain them in production. On the software side, I build backends and full-stack apps with FastAPI, .NET, Symfony (PHP) and Express, and I design clean, responsive interfaces with React. My stack includes Python, C#, PHP, MLflow, DVC, Docker, Kubernetes, GitHub Actions and Azure, and I hold NVIDIA, IBM and Azure certifications. I'm open to freelance work, internships and AI, software engineering or MLOps roles."
  ],

  links: {
    github: "https://github.com/ysnbs",
    linkedin: "https://www.linkedin.com/in/ben-slama-mohamed-yassin-84b039318/",
    upwork: "", // TODO: paste your Upwork profile URL
    email: "yassinebenslama13@gmail.com" // TODO: the email address you want visitors to use
  },

  // Chatbot backend URL (the FastAPI app on Vercel). Leave empty to show offline mode.
  chatApi: "https://ysnbs-github-io.vercel.app",

  // The four pillars, each backed by evidence
  pillars: [
    {
      id: "ai",
      title: "AI Engineering",
      claim: "Deep learning foundations applied to real problems, from vision to predictive maintenance.",
      evidence: [
        "NVIDIA DLI: Fundamentals of Deep Learning",
        "NVIDIA DLI: Applications of AI for Predictive Maintenance",
        "RoboCup line-follower robot (C++, embedded control)",
        "DataCamp Data Analyst track: ML workflow, classification and regression"
      ],
      tools: ["PyTorch", "scikit-learn", "OpenCV", "NumPy", "Pandas"]
    },
    {
      id: "genai",
      title: "Generative AI",
      claim: "LLM applications grounded in real data with RAG, prompt engineering and tool use.",
      evidence: [
        "NVIDIA DLI: Building LLM Applications with Prompt Engineering",
        "DataCamp: Developing Applications with LangChain",
        "The RAG assistant on this site: retrieval, grounding, sources",
        "In progress: IBM RAG & Agentic AI Professional Certificate"
      ],
      tools: ["LangChain", "Groq API", "Claude API", "ChromaDB", "Embeddings", "Prompt engineering"]
    },
    {
      id: "mlops",
      title: "MLOps",
      claim: "Models and LLM apps shipped with tests, evaluation, tracking and automated deploys.",
      evidence: [
        "DataCamp MLOps Fundamentals track (3 courses)",
        "Udemy AI-300: Azure Machine Learning Operations Engineer",
        "FireGuard: DVC + MLflow pipeline with quality gates, model registry, monitoring and drift detection",
        "Diabetes Risk Prediction: drift-triggered automatic retraining with a champion quality gate",
        "This site's assistant: GitHub Actions → RAG eval → MLflow → deploy",
        "Dockerised multi-service systems (chatapp, ytcli)"
      ],
      tools: ["MLflow", "Docker", "GitHub Actions", "pytest", "CI/CD"]
    },
    {
      id: "azure",
      title: "Microsoft Azure",
      claim: "Cloud fundamentals through Azure ML operations, with a real workload packaged and ready for Azure.",
      evidence: [
        "DataCamp Microsoft Azure Fundamentals (AZ-900) track",
        "Azure architecture & services: containers, VMs, networking",
        "Udemy AI-300: Azure MLOps engineer exam prep",
        "RAG assistant Azure-ready: Docker image, Bicep template and CI deploy job for Azure Container Apps"
      ],
      tools: ["Azure Container Apps", "Azure ML", "ACR", "Bicep", "AZ-900"]
    }
  ],

  skills: [
    { group: "Generative AI", items: ["LLMs", "RAG", "Prompt engineering", "LangChain", "Groq API", "Claude API", "ChromaDB", "Embeddings", "Vector search", "Agents & tool use", "MCP"] },
    { group: "AI / ML", items: ["PyTorch", "Deep learning", "scikit-learn", "OpenCV", "XGBoost", "LightGBM", "YOLO", "Feature selection", "Predictive maintenance"] },
    { group: "MLOps & Cloud", items: ["MLflow", "DVC", "Optuna", "Docker", "GitHub Actions", "CI/CD", "Prometheus", "Grafana", "Evidently", "Kubernetes", "Trivy", "AWS S3", "Azure", "Azure ML", "Container Apps", "Bicep"] },
    { group: "Data", items: ["Python", "Pandas", "NumPy", "SQL", "Power BI", "DAX", "Power Query", "Matplotlib", "Seaborn", "Statistics"] },
    { group: "Software", items: ["FastAPI", "C#", ".NET", "WebSockets", "PostgreSQL", "Redis", "C++", "Java", "PHP", "Symfony", "JavaScript", "React", "Express", "Supabase", "Electron"] }
  ],

  projects: [
    {
      name: "Portfolio RAG Assistant",
      featured: true,
      flagship: true,
      summary: "The assistant on this page. FastAPI streams answers from Groq (gpt-oss-120b), grounded on a ChromaDB vector index of my work, with sources shown. Every push runs lint, tests and a retrieval and faithfulness evaluation logged to MLflow. It runs on Vercel and is ready to deploy on Azure Container Apps (Docker image + Bicep).",
      tags: ["RAG", "FastAPI", "Groq", "ChromaDB", "fastembed", "MLflow", "GitHub Actions", "Vercel", "Azure"],
      repo: "https://github.com/ysnbs/ysnbs.github.io/tree/main/chatbot-api"
    },
    {
      name: "Study Coach: MCP Server for Exam Preparation",
      featured: true,
      summary: "An MCP server that turns Claude into a personal exam coach: placement quiz, three lessons matched to the student's level with real YouTube videos, 30-question tests graded by plain Python (not the AI), and step locks the AI cannot skip. Reads PDF and Word courses with OCR for scans, and runs locally over stdio or online on Fly.io behind a GitHub OAuth 2.1 login, with 70 pytest tests.",
      tags: ["MCP", "Python", "OAuth 2.1", "Docker", "Fly.io", "pytest"],
      repo: "https://github.com/ysnbs/MCP_Study"
    },
    {
      name: "MindPing: AI Quiz Notifications",
      featured: false,
      summary: "A tray desktop app against brain rot: pick a topic, Groq writes a multiple-choice course sized to it, and questions arrive one at a time as native notifications on the rhythm you choose. Electron with sandboxed pages and an encrypted API key; GitHub Actions builds auto-updating Windows, macOS and Linux installers.",
      tags: ["Electron", "JavaScript", "Groq API", "LLMs", "GitHub Actions"],
      repo: "https://github.com/ysnbs/MindPing"
    },
    {
      name: "Cross-Browser Tab Sound",
      featured: false,
      summary: "A Manifest V3 extension for Chrome, Edge and Brave plus a local Node.js WebSocket hub, so only one tab plays sound at a time across all browsers, by priority and fallback rules you set. A pure decide function picks the tab that plays, tested with node:test.",
      tags: ["JavaScript", "Chrome Extension", "Node.js", "WebSockets"],
      repo: "https://github.com/ysnbs/cross_browser_tab_sound"
    },
    {
      name: "FireGuard: MLOps Fire & Smoke Detection",
      featured: true,
      summary: "End-to-end MLOps project: a YOLO11s detector spots fire and smoke in camera frames (mAP50 0.79 on a frozen test set). A reproducible DVC + MLflow pipeline with Optuna tuning and quality gates decides which model gets registered, and FastAPI serves it with a live camera dashboard, Prometheus/Grafana monitoring, Evidently drift detection and a hardened Docker image.",
      tags: ["YOLO", "DVC", "MLflow", "Optuna", "FastAPI", "Prometheus", "Grafana", "Docker"],
      repo: "https://github.com/ysnbs/MLOPS-PFE-PROJECT"
    },
    {
      name: "Diabetes Risk Prediction: Self-Retraining MLOps",
      featured: true,
      summary: "End-to-end MLOps on the Pima diabetes dataset where the loop closes itself: production predictions and real outcomes are logged, Evidently detects drift, a Prometheus/Grafana alert triggers GitHub Actions to retrain on the new labeled cases, and a quality gate only promotes the model if it is not worse than the MLflow champion. Logistic regression beat XGBoost and LightGBM (test ROC-AUC 0.816, recall 0.741). 6-stage DVC pipeline on AWS S3, Trivy-scanned images, hardened Kubernetes deployment.",
      tags: ["MLflow", "DVC", "AWS S3", "Evidently", "GitHub Actions", "Kubernetes", "FastAPI", "Optuna"],
      repo: "https://github.com/ysnbs/diabetes_detection"
    },
    {
      name: "Herd Management SaaS",
      featured: false,
      summary: "Responsive web app for farmers to manage a herd: animals, births, vaccinations, events, an archive of sold or dead animals and a financial report, with sign-up and e-mail confirmation and a French/Arabic (RTL) interface. Live on Vercel.",
      tags: ["React", "Vite", "Express", "Supabase", "PostgreSQL", "Vercel"],
      repo: "https://github.com/ysnbs/saasagriapp"
    },
    {
      name: "Real-Time Chat Backend",
      featured: false,
      summary: "Messaging backend with REST and WebSockets. Redis Pub/Sub syncs several FastAPI instances, PostgreSQL stores everything, and each service ships as its own Docker Compose stack so they can run on separate machines.",
      tags: ["FastAPI", "WebSockets", "Redis Pub/Sub", "PostgreSQL", "Docker"],
      repo: "https://github.com/ysnbs/chatapp"
    },
    {
      name: "ytcli",
      featured: true,
      summary: "An interactive YouTube shell for the terminal. Search, play in mpv, like, comment and manage playlists through the YouTube Data API v3 with OAuth 2.0. Runs locally or in Docker.",
      tags: ["Python", "OAuth 2.0", "YouTube API", "Docker", "CLI"],
      repo: "https://github.com/ysnbs/youtube-cli"
    },
    {
      name: "RoboCup Line Follower",
      featured: false,
      summary: "Control software for a competition line-following robot.",
      tags: ["C++", "Robotics", "Embedded"],
      repo: "https://github.com/ysnbs/suiveur-robcup"
    },
    {
      name: "PrAR",
      featured: false,
      summary: "Java application project.",
      tags: ["Java"],
      repo: "https://github.com/ysnbs/PrAR"
    },
    {
      name: "Airport Ticket Booking",
      featured: false,
      summary: "Web app for booking airport tickets.",
      tags: ["PHP", "MySQL"],
      repo: "https://github.com/ysnbs/reserver_ticket_airport"
    }
  ],

  contributions: [
    {
      name: "Veritas: Let No Lie Pass",
      context: "Unbreaking News 2.0 Hackathon · team El Tabassi de Novo",
      summary: "Chromium extension that fights misinformation by combining text heuristic analysis with a client-side image forensics lab. Co-author.",
      tags: ["JavaScript", "Chrome Extension", "Image forensics"],
      repo: "https://github.com/Souhail-Bel/Unbreaking-News-2.0-Hackathon"
    },
    {
      name: "Aerobotix INSAT: Anniversary CTF Platform",
      context: "Aerobotix INSAT club",
      summary: "Capture-the-flag platform for the club's anniversary event.", // TODO: describe your role
      tags: ["CTF", "Web"],
      repo: "https://github.com/Aerobotix-INSAT/Anniversary-CTF-Platform"
    },
    {
      name: "FitTrack",
      context: "Team project · PHP + Supabase",
      summary: "Built authentication with remember-me and the diary service for a fitness tracker with dashboards, food database and progress analytics.",
      tags: ["PHP", "Supabase", "Auth"],
      repo: "https://github.com/Yassinecoder06/Fitness_Tracker"
    },
    {
      name: "FitTrack (Symfony rebuild)",
      context: "Team project · 8 commits",
      summary: "Ported auth (login, sign-up, remember-me) and the diary to Symfony, and fixed the dashboard and navigation.",
      tags: ["Symfony", "PHP", "Doctrine"],
      repo: "https://github.com/MohammedAmine-dev/Fitness_Tracker_Symfony"
    },
    {
      name: "Pharmacy Management System",
      context: "Team project · Java",
      summary: "Redesigned the desktop UI (v2.0). PR merged January 2026.",
      tags: ["Java", "UI"],
      repo: "https://github.com/Warrior-Thorofin/Projet-Gestion-De-Pharmacie"
    }
  ],

  // pillar: ai | genai | mlops | azure | data  ·  status: done | progress
  certifications: [
    { title: "Building LLM Applications with Prompt Engineering", issuer: "NVIDIA DLI", date: "Apr 2026", pillar: "genai", status: "done", url: "assets/certs/nvidia-building-llm-applications-prompt-engineering.pdf", verify: "https://learn.nvidia.com/certificates?id=gXyDk8NYTWeQtBbzZHryPQ" },
    { title: "Fundamentals of Deep Learning", issuer: "NVIDIA DLI", date: "Oct 2026", pillar: "ai", status: "done", url: "assets/certs/nvidia-fundamentals-of-deep-learning.pdf", verify: "https://learn.nvidia.com/certificates?id=nQI7-tLARsixGMQV1AkyBQ" },
    { title: "Applications of AI for Predictive Maintenance", issuer: "NVIDIA DLI", date: "Oct 2026", pillar: "ai", status: "done", url: "assets/certs/nvidia-ai-for-predictive-maintenance.pdf", verify: "https://learn.nvidia.com/certificates?id=P1kAX0yfT0CLp-AGvZNvbw" },
    { title: "MLOps Fundamentals (track)", issuer: "DataCamp", date: "Nov 2026", pillar: "mlops", status: "done",
      detail: "MLOps Concepts · Developing ML Models for Production · MLOps Deployment & Life Cycling",
      url: "https://www.datacamp.com/completed/statement-of-accomplishment/track/261db08ab9abf056cd5f3b740c7627b8d394039e" },
    { title: "AI-300: Azure Machine Learning Operations Engineer", issuer: "Udemy", date: "2026", pillar: "azure", status: "done",
      url: "https://www.udemy.com/course/ai-300-azure-machine-learning-operations-engineer-exam-prep/" },
    { title: "Microsoft Azure Fundamentals AZ-900 (track)", issuer: "DataCamp", date: "Nov 2026", pillar: "azure", status: "done",
      detail: "Understanding Cloud Computing · Understanding Microsoft Azure · Azure Architecture & Services",
      url: "https://www.datacamp.com/completed/statement-of-accomplishment/track/4a5dc74afd11cfe02b686730e25eb07d81f2049c" },
    { title: "Developing Applications with LangChain", issuer: "DataCamp", date: "2026", pillar: "genai", status: "done", url: "" },
    { title: "Data Analysis with Power BI", issuer: "DataCamp", date: "2026", pillar: "data", status: "done", url: "" },
    { title: "Data Analyst in Python (track)", issuer: "DataCamp", date: "2026", pillar: "data", status: "done", url: "" },
    { title: "Generative AI and LLMs: Architecture and Data Preparation", issuer: "Coursera · IBM", date: "Nov 2026", pillar: "genai", status: "done", url: "https://coursera.org/verify/31KB662SJN92" },
    { title: "Gen AI Foundational Models for NLP & Language Understanding", issuer: "Coursera · IBM", date: "Nov 2026", pillar: "genai", status: "done", url: "https://coursera.org/verify/QS7PWGR2PNWP" },
    { title: "IBM RAG and Agentic AI Professional Certificate", issuer: "Coursera · IBM", date: "In progress", pillar: "genai", status: "progress", url: "" },
    { title: "Claude Fundamentals (track)", issuer: "DataCamp", date: "In progress", pillar: "genai", status: "progress", url: "" }
  ],

  // Learning path, oldest to newest
  timeline: [
    { when: "2026", what: "Data Analyst in Python", note: "Pandas, statistics, visualisation, intro to ML" },
    { when: "2026", what: "Power BI", note: "Modelling, DAX, dashboards" },
    { when: "2026", what: "Generative AI", note: "NVIDIA prompt engineering · LangChain" },
    { when: "Oct 2026", what: "Deep learning", note: "NVIDIA Fundamentals of Deep Learning" },
    { when: "Nov 2026", what: "Azure AZ-900", note: "Cloud, architecture & services" },
    { when: "Nov 2026", what: "MLOps", note: "MLOps Fundamentals · AI-300 Azure MLOps" },
    { when: "Now", what: "RAG & agents", note: "IBM RAG & Agentic AI · building this site's assistant" }
  ]
};
