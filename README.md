<div align="center">

# ADST (Autonomous Data Science Team)

### An end-to-end autonomous data science pipeline powered by specialized agents

[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge)](LICENSE)

**Upload a dataset. Let the agents work. Get a full analysis.**

[Key Features](#key-features) · [Quick Start](#quick-start) · [Architecture](docs/ARCHITECTURE.md) · [API Reference](docs/API_DOCS.md) · [Workflow](docs/WORKFLOW.md)

---

</div>

## Overview

ADST is an autonomous data science platform that ingests tabular datasets (CSV/JSON), deploys a coordinated team of specialized agents, and produces a complete analytical output; profiling, quality audits, ML modeling, professional visualizations, and executive reports with zero manual intervention.


## Key Features

- **Autonomous Pipeline** — Upload a file and the system handles everything end-to-end
- **Specialized AI Agents** — 6 domain-specific agents (Profiling, Quality, EDA, ML Engineering, Visualization, Reporting)
- **Smart Problem Detection** — Automatically infers classification vs regression from target variable characteristics
- **18+ Professional Charts** — Correlation heatmaps, violin plots, KDE, ROC curves, confusion matrices, pair plots, and more
- **Real AutoML** — Trains Random Forest, Logistic/Linear Regression, and XGBoost (simulated ensemble) with real metrics
- **Professional Reports** — Markdown technical reports with tables, quality scores, and actionable recommendations
- **Live Agent Monitoring** — Real-time execution graph with animated status indicators and simulated terminal logs
- **Dataset Quick-Launch** — 3 built-in sample datasets for instant demonstration

## Architecture

```
┌──────────────────────────────────────────────────────┐
│                   Frontend (Next.js)                 │
│   Landing · Workspace · Dashboard · Visuals · Reports │
└──────────────────────┬───────────────────────────────┘
                       │ REST API
┌──────────────────────┴───────────────────────────────┐
│                  Backend (FastAPI)                    │
│  Upload · Analyze · Dashboard · Models · Reports     │
└──────────────────────┬───────────────────────────────┘
                       │
┌──────────────────────┴───────────────────────────────┐
│              Pipeline Engine (Python)                 │
│  Discovery → Modeling → Reporting → Visualizations    │
└──────────────────────────────────────────────────────┘
```

> See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the complete system architecture with Mermaid diagrams.

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- npm or yarn

### 1. Clone the repository

```bash
git clone https://github.com/ChaitanyaShah26/ADST.git
cd ADST
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
uv venv     # using uv
        # OR
python -m venv venv     # using python
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your API keys (optional — pipeline works without LLM keys)

# Start the server
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.local.example .env.local
# Edit .env.local if needed

# Start development server
npm run dev
```

### 4. Open the application

Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

1. **Upload a Dataset** — Drag and drop a `.csv` or `.json` file, or click "browse"
2. **Or Quick-Launch** — Click one of the 3 sample datasets (heart disease, Boston housing, customer segments)
3. **Watch the Agents** — Observe the execution graph and terminal logs as agents process your data
4. **Explore Results** — Once complete, navigate through:
   - **Dashboard** — Key metrics, model comparison chart, dataset overview table
   - **Leaderboard** — Ranked model performance with scores
   - **Visuals** — 18+ interactive charts (heatmaps, violin plots, ROC curves, etc.)
   - **Reports** — Full technical report and executive brief with markdown rendering

## Sample Datasets

| Dataset | Rows | Columns | Target | Task |
|---------|------|---------|--------|------|
| `heart_disease_risk.csv` | 12,500 | 14 | `risk_level` | Classification |
| `boston_housing_pricing.csv` | 506 | 12 | `median_price` | Regression |
| `ecom_customer_segments.json` | 840 | 8 | `cluster_id` | Clustering |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16, React 19, Tailwind CSS 4, Framer Motion, Chart.js, Zustand, TanStack Query v5 |
| **Backend** | FastAPI, SQLAlchemy (async), SQLite, Pydantic, Uvicorn |
| **AI/ML** | CrewAI, scikit-learn, pandas, numpy |
| **Visualization** | Chart.js (via react-chartjs-2), custom SVG renderers |

## Project Structure

```
ADST/
├── backend/
│   ├── app/
│   │   ├── api/endpoints/     # 7 REST endpoint modules
│   │   ├── agents/            # AI agent definitions and tools
│   │   ├── core/              # Config, database setup
│   │   ├── models/            # SQLAlchemy ORM models
│   │   ├── schemas/           # Pydantic request/response schemas
│   │   └── services/          # Pipeline engine and visualization generator
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── app/               # Next.js App Router pages
│   │   ├── components/        # Shared React components
│   │   ├── lib/               # API client functions
│   │   ├── store/             # Zustand state management
│   │   └── types/             # TypeScript type definitions
│   ├── package.json
│   └── .env.local.example
└── docs/                      # Project documentation
    ├── AGENTS.md
    ├── ARCHITECTURE.md
    ├── API_DOCS.md
    ├── TECH_SPEC.md
    └── WORKFLOW.md
```

## Documentation

| Document | Description |
|----------|-------------|
| [AGENTS.md](docs/AGENTS.md) | AI agent roles, responsibilities, and tools |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Complete system architecture with Mermaid diagrams |
| [TECH_SPEC.md](docs/TECH_SPEC.md) | Technical specifications and design decisions |
| [API_DOCS.md](docs/API_DOCS.md) | REST API endpoint documentation |
| [WORKFLOW.md](docs/WORKFLOW.md) | End-to-end pipeline workflow |