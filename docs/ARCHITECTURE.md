# ARCHITECTURE.md — System Architecture

> Complete system architecture for the Autonomous Data Science Team (ADST) platform.

## High-Level Architecture

```mermaid
graph TB
    subgraph Client["Client Layer"]
        Browser["Web Browser"]
    end

    subgraph Frontend["Frontend — Next.js 16 + React 19"]
        Landing["Landing Page<br/><i>/</i>"]
        Workspace["Workspace Page<br/><i>/workspace/[id]</i>"]
        Dashboard["Dashboard Tab"]
        Leaderboard["Leaderboard Tab"]
        Visuals["Visuals Tab"]
        Reports["Reports Tab"]
    end

    subgraph API["API Layer — FastAPI"]
        Upload["POST /api/upload"]
        Analyze["POST /api/analyze"]
        DashboardAPI["GET /api/dashboard/:id"]
        ModelsAPI["GET /api/models/:id"]
        ReportsAPI["GET /api/reports/:id"]
        VisualsAPI["GET /api/visualizations/:id"]
        AgentsAPI["GET /api/agents/:id"]
        WorkflowsAPI["GET /api/workflows/:id"]
    end

    subgraph Pipeline["Pipeline Engine — Python"]
        Discovery["Discovery Crew<br/><i>Profiler + Quality</i>"]
        Modeling["Model Optimization<br/><i>AutoML Training</i>"]
        Reporting["Reporting<br/><i>Technical + Executive</i>"]
        Visualization["Visualization<br/><i>18+ Chart Types</i>"]
    end

    subgraph Storage["Storage Layer"]
        SQLite[("SQLite Database<br/>datasets, workflows,<br/>agent_executions,<br/>dashboard_assets")]
        FileStore[("File System<br/>uploads/")]
    end

    Browser --> Landing
    Landing --> Upload
    Upload --> FileStore
    Upload --> SQLite
    Landing --> Analyze
    Analyze --> Pipeline
    Browser --> Workspace
    Workspace --> DashboardAPI
    Workspace --> ModelsAPI
    Workspace --> ReportsAPI
    Workspace --> VisualsAPI
    Workspace --> AgentsAPI
    DashboardAPI --> SQLite
    ModelsAPI --> SQLite
    ReportsAPI --> SQLite
    VisualsAPI --> SQLite
    AgentsAPI --> SQLite
    WorkflowsAPI --> SQLite
    Pipeline --> Discovery
    Discovery --> Modeling
    Modeling --> Reporting
    Modeling --> Visualization
    Pipeline --> SQLite
```

## Data Flow Architecture

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as FastAPI
    participant P as Pipeline
    participant DB as SQLite

    U->>F: Upload CSV/JSON
    F->>A: POST /api/upload
    A->>DB: INSERT Dataset
    A->>A: Save file to uploads/
    A-->>F: { dataset_id }

    U->>F: Click "Analyze"
    F->>A: POST /api/analyze
    A->>DB: INSERT Workflow (status=pending)
    A->>P: BackgroundTask(execute_adst_pipeline)
    A-->>F: { workflow_id, status: "running" }

    loop Polling (every 1.5s)
        F->>A: GET /api/agents/{workflow_id}
        A->>DB: SELECT AgentExecution
        A-->>F: { agents: [...] }
    end

    P->>DB: UPDATE Workflow status=running
    P->>DB: INSERT AgentExecution (Discovery)
    P->>P: Run profiler + quality tools
    P->>DB: UPDATE AgentExecution (completed)

    P->>DB: INSERT AgentExecution (Modeling)
    P->>P: Run AutoML trainer
    P->>DB: UPDATE AgentExecution (completed)

    P->>DB: INSERT AgentExecution (Reporting)
    P->>P: Generate reports
    P->>DB: UPDATE AgentExecution (completed)

    P->>DB: INSERT AgentExecution (Visualization)
    P->>P: Generate 18+ charts
    P->>DB: UPDATE AgentExecution (completed)

    P->>DB: INSERT DashboardAsset (×6)
    P->>DB: UPDATE Workflow status=completed

    F->>A: GET /api/dashboard/{dataset_id}
    A->>DB: SELECT DashboardAsset
    A-->>F: { summary, metrics, charts }
```

## Database Schema

```mermaid
erDiagram
    DATASETS {
        string id PK
        string filename
        string filepath
        datetime uploaded_at
        json metadata_json
    }

    WORKFLOWS {
        string id PK
        string dataset_id FK
        string status
        string problem_type
        datetime started_at
        datetime completed_at
    }

    AGENT_EXECUTIONS {
        string id PK
        string workflow_id FK
        string agent_name
        string status
        json outputs
        datetime started_at
        datetime completed_at
    }

    DASHBOARD_ASSETS {
        string id PK
        string dataset_id FK
        string asset_category
        json payload
        datetime created_at
    }

    DATASETS ||--o{ WORKFLOWS : "has"
    WORKFLOWS ||--o{ AGENT_EXECUTIONS : "has"
    DATASETS ||--o{ DASHBOARD_ASSETS : "has"
```

## Frontend Architecture

```mermaid
graph LR
    subgraph Pages["Next.js App Router"]
        Landing["page.tsx<br/>Landing / Upload"]
        Workspace["workspace/[id]/page.tsx<br/>Workspace Dashboard"]
    end

    subgraph State["State Management"]
        Zustand["Zustand Store<br/>activeTab"]
        TanStack["TanStack Query<br/>Server State Cache"]
    end

    subgraph Components["Component Tree"]
        AgentGraph["AgentGraph<br/><i>SVG execution graph</i>"]
        TerminalLogs["TerminalLogs<br/><i>Simulated logs</i>"]
        DashboardTab["DashboardTab<br/><i>Metrics + Charts</i>"]
        LeaderboardTab["LeaderboardTab<br/><i>Model rankings</i>"]
        VisualsTab["VisualsTab<br/><i>18+ chart types</i>"]
        ReportsTab["ReportsTab<br/><i>Markdown reports</i>"]
        RenderChart["RenderChart<br/><i>Chart.js + SVG</i>"]
    end

    subgraph API["API Layer"]
        API["lib/api.ts<br/><i>8 fetch functions</i>"]
    end

    Landing --> API
    Workspace --> API
    Workspace --> Zustand
    Workspace --> TanStack
    Workspace --> AgentGraph
    Workspace --> TerminalLogs
    Workspace --> DashboardTab
    Workspace --> LeaderboardTab
    Workspace --> VisualsTab
    Workspace --> ReportsTab
    DashboardTab --> RenderChart
    VisualsTab --> RenderChart
```

## Backend Architecture

```mermaid
graph TB
    subgraph App["FastAPI Application"]
        Main["main.py<br/><i>CORS, Lifespan, Router</i>"]
        Router["api/router.py<br/><i>7 endpoint modules</i>"]
    end

    subgraph Endpoints["API Endpoints"]
        EP1["datasets.py<br/><i>POST /upload</i>"]
        EP2["workflows.py<br/><i>POST /analyze, GET /workflows/:id</i>"]
        EP3["dashboard.py<br/><i>GET /dashboard/:id</i>"]
        EP4["models_routes.py<br/><i>GET /models/:id</i>"]
        EP5["reports.py<br/><i>GET /reports/:id</i>"]
        EP6["agents.py<br/><i>GET /agents/:id</i>"]
        EP7["visualizations.py<br/><i>GET /visualizations/:id</i>"]
    end

    subgraph Services["Services Layer"]
        Workflow["workflow_service.py<br/><i>Pipeline orchestrator</i>"]
        Visualizations["visualizations.py<br/><i>Chart generator</i>"]
    end

    subgraph Agents["Agent Layer"]
        Tools["tools.py<br/><i>3 @tool functions</i>"]
        AgentDefs["agents.py<br/><i>6 Agent definitions</i>"]
        Crew["crew.py<br/><i>ADSTOrchestrator</i>"]
        Tasks["tasks.py<br/><i>5 Task definitions</i>"]
    end

    subgraph Core["Core Infrastructure"]
        Config["config.py<br/><i>Settings from .env</i>"]
        Database["database.py<br/><i>Async SQLAlchemy</i>"]
    end

    subgraph Models["Data Models"]
        ORM["models.py<br/><i>4 ORM models</i>"]
        Schemas["schemas.py<br/><i>Pydantic schemas</i>"]
    end

    Main --> Router
    Router --> EP1
    Router --> EP2
    Router --> EP3
    Router --> EP4
    Router --> EP5
    Router --> EP6
    Router --> EP7
    EP2 --> Workflow
    Workflow --> Tools
    Workflow --> Visualizations
    Workflow --> ORM
    EP3 --> ORM
    EP4 --> ORM
    EP5 --> ORM
    EP6 --> ORM
    EP7 --> ORM
    Tools --> AgentDefs
    AgentDefs --> Crew
    AgentDefs --> Tasks
    App --> Database
    App --> Config
```

## Visualization Pipeline

```mermaid
graph TD
    Input["Dataset File"] --> Analyze["Dataset Analysis"]
    Analyze --> |"Numeric features?"| Numeric["Numeric Analysis"]
    Analyze --> |"Categorical features?"| Categorical["Categorical Analysis"]
    Analyze --> |"Target variable?"| Target["Target Analysis"]

    Numeric --> |"≥2 cols"| Heatmap["Correlation Heatmap"]
    Numeric --> |"≥2 cols"| Histograms["Feature Histograms"]
    Numeric --> |"≥2 cols"| BoxPlot["Box + Violin Plot"]
    Numeric --> |"≤8 cols"| Violin["Violin Plot"]
    Numeric --> |"≥2 cols"| KDE["KDE Overlay"]
    Numeric --> |"≥2 cols"| Scatter["Scatter Plot"]
    Numeric --> PairPlot["Pair Plot Matrix"]

    Categorical --> CountPlot["Count Plots"]

    Target --> |"Classification"| ClassDist["Class Distribution"]
    Target --> |"Classification"| ConfMatrix["Confusion Matrix"]
    Target --> |"Binary"| ROCCurve["ROC Curve"]
    Target --> |"Regression"| Residuals["Residual Plot"]
    Target --> |"Regression"| PredActual["Predicted vs Actual"]
    Target --> ECDF["ECDF Line"]

    Analyze --> Importance["Feature Importance"]
    Analyze --> Missing["Missing Values"]
```

## Deployment Architecture

```mermaid
graph TB
    subgraph Production["Production Deployment"]
        reverseProxy["Nginx / Reverse Proxy"]
        frontendBuild["Next.js Static Export"]
        backendServer["Uvicorn / Gunicorn"]
        database["PostgreSQL / SQLite"]
        filesystem["Object Storage / Local FS"]
    end

    reverseProxy --> frontendBuild
    reverseProxy --> |"/api/*"| backendServer
    backendServer --> database
    backendServer --> filesystem
```

## Technology Matrix

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| Frontend Framework | Next.js | 16.2.9 | React SSR/SSG, App Router |
| UI Library | React | 19 | Component rendering |
| Styling | Tailwind CSS | 4 | Utility-first CSS |
| Animations | Framer Motion | 12.42 | Page transitions, micro-interactions |
| Charts | Chart.js | — | Data visualization |
| State | Zustand | — | Client state (active tab) |
| Server State | TanStack Query | 5 | API caching, polling |
| Markdown | react-markdown | 10.1 | Report rendering |
| Backend Framework | FastAPI | 0.115+ | REST API |
| ORM | SQLAlchemy | async | Database operations |
| Database | SQLite | — | Data storage |
| AI Agents | CrewAI | 1.15+ | Agent orchestration |
| ML | scikit-learn | — | Model training |
| Data | pandas / numpy | — | Data manipulation |
