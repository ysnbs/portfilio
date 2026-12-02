# Portfolio: Mohamed Yassine Ben Slama

AI Engineer · Generative AI · MLOps · Azure. Static site (GitHub Pages) plus a RAG assistant backend (FastAPI on Azure Container Apps).

```
index.html, css/, js/          the site (no build step)
  js/data.js                   ← ALL content lives here: edit this file only
  js/hero3d.js                 Three.js neural-field hero
  js/character.js              robot whose eyes follow the cursor
  js/chat.js                   chat widget (SSE streaming, offline fallback)
metrics.json                   latest RAG eval scores (written by CI)
chatbot-api/                   FastAPI + RAG backend
  app/                         rag.py (fastembed + cosine search), llm.py (Claude), main.py (API)
  knowledge/                   generated from js/data.js + assistant.md (hand-written)
  eval/                        20 test questions, hit-rate + faithfulness, MLflow logging
  infra/main.bicep             Azure Container Apps + secrets + scale-to-zero
.github/workflows/rag-ci.yml   lint → tests → eval gate → MLflow → ACR build → Bicep deploy
```

## 1. Fill in your details
Open `js/data.js` and fill every `TODO`: email, Upwork URL, degree, CV (`assets/cv.pdf`), credential links for NVIDIA, LangChain and Power BI, and your role on the Aerobotix CTF platform.

## 2. Run locally
```bash
python -m http.server 8000                # site → http://localhost:8000
cd chatbot-api
python -m venv .venv && .venv/Scripts/pip install -r requirements-dev.txt
cp .env.example .env                      # add ANTHROPIC_API_KEY
.venv/Scripts/fastapi dev --port 8010     # API → http://localhost:8010
```
Set `chatApi: "http://localhost:8010"` in `js/data.js` to point the widget at your local API. With `chatApi` empty, the widget runs in offline mode and answers from `data.js`.

After editing `data.js`, rebuild the knowledge base and re-run the eval:
```bash
node chatbot-api/scripts/build_knowledge.mjs
cd chatbot-api && .venv/Scripts/python -m eval.run_eval          # add --judge with an API key
.venv/Scripts/mlflow ui --backend-store-uri sqlite:///mlflow.db  # browse runs
```

## 3. Publish the site (GitHub Pages)
1. Create a repo named **`ysnbs.github.io`** and push this folder to `main`.
2. Settings → Pages → Deploy from branch `main` / root. The site goes live at https://ysnbs.github.io

## 4. Deploy the assistant to Azure
One-time setup (Azure for Students credit works):
```bash
az group create -n portfolio-rg -l westeurope
az acr create -g portfolio-rg -n <youracr> --sku Basic --admin-enabled true
```
Then in GitHub → Settings → Secrets and variables → Actions:
- Secrets: `ANTHROPIC_API_KEY`, `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` (an OIDC federated credential on an app registration with Contributor on the resource group)
- Variables: `AZURE_ACR_NAME`, `AZURE_RESOURCE_GROUP`

Each push then tests, evaluates, publishes `metrics.json`, builds the image and deploys. Copy the `url` output into `chatApi` in `js/data.js`.

**Cost:** the default model is `claude-opus-5-5`. For a public chatbot, `CLAUDE_MODEL=claude-haiku-5-5` (the Bicep `claudeModel` param) costs about 40× less.
