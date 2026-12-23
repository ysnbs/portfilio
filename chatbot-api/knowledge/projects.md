# Projects

Overview of all of Yassine's personal projects (12 in total): Portfolio RAG Assistant (RAG, FastAPI, Groq); Study Coach: MCP Server for Exam Preparation (MCP, Python, OAuth 2.1); MindPing: AI Quiz Notifications (Electron, JavaScript, Groq API); Cross-Browser Tab Sound (JavaScript, Chrome Extension, Node.js); FireGuard: MLOps Fire & Smoke Detection (YOLO, DVC, MLflow); Diabetes Risk Prediction: Self-Retraining MLOps (MLflow, DVC, AWS S3); Herd Management SaaS (React, Vite, Express); Real-Time Chat Backend (FastAPI, WebSockets, Redis Pub/Sub); ytcli (Python, OAuth 2.0, YouTube API); RoboCup Line Follower (C++, Robotics, Embedded); PrAR (Java); Airport Ticket Booking (PHP, MySQL). Each project has its own section with details.

## Portfolio RAG Assistant
The assistant on this page. FastAPI streams answers from Groq (gpt-oss-120b), grounded on a ChromaDB vector index of my work, with sources shown. Every push runs lint, tests and a retrieval and faithfulness evaluation logged to MLflow. It runs on Vercel and is ready to deploy on Azure Container Apps (Docker image + Bicep).
Tech stack: RAG, FastAPI, Groq, ChromaDB, fastembed, MLflow, GitHub Actions, Vercel, Azure.
Repository: https://github.com/ysnbs/ysnbs.github.io/tree/main/chatbot-api

## Study Coach: MCP Server for Exam Preparation
An MCP server that turns Claude into a personal exam coach: placement quiz, three lessons matched to the student's level with real YouTube videos, 30-question tests graded by plain Python (not the AI), and step locks the AI cannot skip. Reads PDF and Word courses with OCR for scans, and runs locally over stdio or online on Fly.io behind a GitHub OAuth 2.1 login, with 70 pytest tests.
Tech stack: MCP, Python, OAuth 2.1, Docker, Fly.io, pytest.
Repository: https://github.com/ysnbs/MCP_Study

## MindPing: AI Quiz Notifications
A tray desktop app against brain rot: pick a topic, Groq writes a multiple-choice course sized to it, and questions arrive one at a time as native notifications on the rhythm you choose. Electron with sandboxed pages and an encrypted API key; GitHub Actions builds auto-updating Windows, macOS and Linux installers.
Tech stack: Electron, JavaScript, Groq API, LLMs, GitHub Actions.
Repository: https://github.com/ysnbs/MindPing

## Cross-Browser Tab Sound
A Manifest V3 extension for Chrome, Edge and Brave plus a local Node.js WebSocket hub, so only one tab plays sound at a time across all browsers, by priority and fallback rules you set. A pure decide function picks the tab that plays, tested with node:test.
Tech stack: JavaScript, Chrome Extension, Node.js, WebSockets.
Repository: https://github.com/ysnbs/cross_browser_tab_sound

## FireGuard: MLOps Fire & Smoke Detection
End-to-end MLOps project: a YOLO11s detector spots fire and smoke in camera frames (mAP50 0.79 on a frozen test set). A reproducible DVC + MLflow pipeline with Optuna tuning and quality gates decides which model gets registered, and FastAPI serves it with a live camera dashboard, Prometheus/Grafana monitoring, Evidently drift detection and a hardened Docker image.
Tech stack: YOLO, DVC, MLflow, Optuna, FastAPI, Prometheus, Grafana, Docker.
Repository: https://github.com/ysnbs/MLOPS-PFE-PROJECT

## Diabetes Risk Prediction: Self-Retraining MLOps
End-to-end MLOps on the Pima diabetes dataset where the loop closes itself: production predictions and real outcomes are logged, Evidently detects drift, a Prometheus/Grafana alert triggers GitHub Actions to retrain on the new labeled cases, and a quality gate only promotes the model if it is not worse than the MLflow champion. Logistic regression beat XGBoost and LightGBM (test ROC-AUC 0.816, recall 0.741). 6-stage DVC pipeline on AWS S3, Trivy-scanned images, hardened Kubernetes deployment.
Tech stack: MLflow, DVC, AWS S3, Evidently, GitHub Actions, Kubernetes, FastAPI, Optuna.
Repository: https://github.com/ysnbs/diabetes_detection

## Herd Management SaaS
Responsive web app for farmers to manage a herd: animals, births, vaccinations, events, an archive of sold or dead animals and a financial report, with sign-up and e-mail confirmation and a French/Arabic (RTL) interface. Live on Vercel.
Tech stack: React, Vite, Express, Supabase, PostgreSQL, Vercel.
Repository: https://github.com/ysnbs/saasagriapp

## Real-Time Chat Backend
Messaging backend with REST and WebSockets. Redis Pub/Sub syncs several FastAPI instances, PostgreSQL stores everything, and each service ships as its own Docker Compose stack so they can run on separate machines.
Tech stack: FastAPI, WebSockets, Redis Pub/Sub, PostgreSQL, Docker.
Repository: https://github.com/ysnbs/chatapp

## ytcli
An interactive YouTube shell for the terminal. Search, play in mpv, like, comment and manage playlists through the YouTube Data API v3 with OAuth 2.0. Runs locally or in Docker.
Tech stack: Python, OAuth 2.0, YouTube API, Docker, CLI.
Repository: https://github.com/ysnbs/youtube-cli

## RoboCup Line Follower
Control software for a competition line-following robot.
Tech stack: C++, Robotics, Embedded.
Repository: https://github.com/ysnbs/suiveur-robcup

## PrAR
Java application project.
Tech stack: Java.
Repository: https://github.com/ysnbs/PrAR

## Airport Ticket Booking
Web app for booking airport tickets.
Tech stack: PHP, MySQL.
Repository: https://github.com/ysnbs/reserver_ticket_airport
