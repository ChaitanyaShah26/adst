# AGENTS.md — AI Agent System

> ADST deploys a coordinated team of 6 specialized AI agents, each with domain-specific expertise, to autonomously analyze tabular datasets.

## Agent Architecture

```
┌─────────────────────────────────────────────────────┐
│              Chief Data Officer (CDO)                │
│            Master Orchestrator Agent                 │
└───────────┬─────────────────────┬───────────────────┘
            │                     │
┌───────────▼───────────┐ ┌───────▼───────────────────┐
│   Discovery & Quality │ │  Model Optimization Crew   │
│         Crew          │ │                            │
├───────────────────────┤ ├────────────────────────────┤
│ • Dataset Profiler    │ │ • ML Engineer              │
│ • Data Quality Auditor│ │                            │
└───────────────────────┘ └────────────────────────────┘
                                    │
                        ┌───────────▼───────────────────┐
                        │  Visualization & Reporting    │
                        │           Crew                │
                        ├───────────────────────────────┤
                        │ • Visualization Agent         │
                        │ • Report Writer               │
                        └───────────────────────────────┘
```

## Agent Definitions

### 1. Chief Data Officer (CDO)

| Property | Value |
|----------|-------|
| **Role** | Master Orchestrator |
| **Goal** | Coordinate all agent crews, manage pipeline state, ensure completion |
| **Backstory** | The strategic leader who orchestrates the entire analytical workflow |

The CDO is not an explicit CrewAI agent — it is the `workflow_service.py` pipeline itself, which sequences all stages and tracks status via `AgentExecution` records.

---

### 2. Discovery Crew

#### 2a. Dataset Profiler

| Property | Value |
|----------|-------|
| **Role** | Dataset Profiling Specialist |
| **Goal** | Parse schema shapes, column layouts, types, and identify potential analytical targets |
| **Backstory** | An expert schema metadata parser who translates raw structural attributes into actionable datasets |
| **Tool** | `dataset_profiler_tool` |
| **LLM** | Groq llama3-70b-8192 or Gemini 1.5 Pro |

**Capabilities:**
- Reads CSV/JSON files and extracts row/column counts
- Identifies data types (int64, float64, object, etc.)
- Counts missing values per column
- Infers the target candidate using heuristics:
  - Checks for common target names (`target`, `label`, `churn`, `class`, `price`, `revenue`, `y`)
  - Falls back to the column with fewest unique values
  - Last resort: uses the last column

#### 2b. Data Quality Auditor

| Property | Value |
|----------|-------|
| **Role** | Data Quality Auditor |
| **Goal** | Inspect datasets for missing cells, row duplications, and highly collinear structures |
| **Backstory** | An auditor focused on dirty data detection, outlining inconsistencies before engineering begins |
| **Tool** | `data_quality_tool` |
| **LLM** | Groq llama3-70b-8192 or Gemini 1.5 Pro |

**Capabilities:**
- Counts duplicate rows
- Computes pairwise correlation matrix and flags |r| > 0.85
- Detects outliers using IQR method (Q1 - 1.5×IQR, Q3 + 1.5×IQR)
- Returns structured JSON with all quality findings

---

### 3. Model Optimization Crew

#### 3a. ML Engineer

| Property | Value |
|----------|-------|
| **Role** | Local Machine Learning Engineer |
| **Goal** | Train regression, classification, or clustering pipelines to establish baseline performance metrics |
| **Backstory** | Builds, executes, and tests algorithmic models locally to find optimal performance metrics |
| **Tool** | `automl_trainer_tool` |
| **LLM** | Groq llama3-70b-8192 or Gemini 1.5 Pro |

**Capabilities:**

| Task Type | Models Trained | Metric |
|-----------|---------------|--------|
| Classification | Random Forest (50 trees), Logistic Regression, XGBoost (simulated ensemble) | Accuracy |
| Regression | Random Forest (50 trees), Linear Regression, XGBoost (simulated ensemble) | R² Score |
| Clustering | K-Means (auto-k), DBSCAN (simulated) | Silhouette Score |

- Performs 80/20 train-test split with `random_state=42`
- Handles categorical encoding via `pd.get_dummies`
- Supports target variable factorization for string labels

---

### 4. Visualization & Reporting Crew

#### 4a. Visualization Agent

| Property | Value |
|----------|-------|
| **Role** | Frontend Analytics UI Architect |
| **Goal** | Design optimal layout placement strategies and structure payload models for frontend Chart.js rendering |
| **Backstory** | Bridges Python metrics and browser UIs, generating minimal, clean configuration structures for components |

**Note:** In the current implementation, visualization generation is handled by `visualizations.py` (direct Python) rather than through the LLM agent. This ensures speed and reliability.

#### 4b. Report Writer

| Property | Value |
|----------|-------|
| **Role** | Business Intelligence Director |
| **Goal** | Compose comprehensive technical markdown documentation and high-level executive briefs |
| **Backstory** | Translates complicated statistical outputs and predictive metrics into readable reports |

**Note:** Report generation is handled by `_default_tech_report()` and `_default_exec_summary()` in `workflow_service.py`. The agent definitions exist for future LLM-powered report enhancement.

---

## Agent Tools

### `dataset_profiler_tool`

```python
@tool("Dataset Profiler Tool")
def dataset_profiler_tool(filepath: str) -> str:
```

**Input:** File path to CSV/JSON
**Output:** JSON with `rows`, `columns`, `schema`, `missing_values`, `target_candidate`

### `data_quality_tool`

```python
@tool("Data Quality and Quality Analyst Tool")
def data_quality_tool(filepath: str) -> str:
```

**Input:** File path to CSV
**Output:** JSON with `duplicate_records`, `highly_correlated_columns`, `outliers_by_column`

### `automl_trainer_tool`

```python
@tool("AutoML Local Model Trainer Tool")
def automl_trainer_tool(filepath: str, problem_type: str, target_column: str) -> str:
```

**Input:** File path, problem type (`classification`/`regression`/`clustering`), target column name
**Output:** JSON with `leaderboard` (ranked models with scores) and `best_model`

---

## LLM Configuration

The system supports two LLM providers, configured via environment variables:

| Provider | Model | Variable |
|----------|-------|----------|
| Groq | llama3-70b-8192 | `GROQ_API_KEY` |
| Google Gemini | gemini-1.5-pro | `GEMINI_API_KEY` |

**Priority:** Groq > Gemini

**Important:** The current pipeline runs all analysis through direct Python function calls (`.func()` on `@tool` objects), bypassing LLM inference entirely. The LLM agents are defined and ready for use but are not required for the pipeline to function.

---

## Agent Execution Tracking

Each agent's execution is tracked in the `agent_executions` database table:

```python
AgentExecution(
    workflow_id="...",
    agent_name="Discovery & Quality Crew",
    status="running" | "completed" | "failed",
    outputs={"parsed": {...}},
    started_at=datetime.utcnow(),
    completed_at=datetime.utcnow()
)
```

The frontend polls `GET /api/agents/{workflow_id}` every 1.5 seconds to update the execution graph and terminal logs in real-time.

---

## Adding New Agents

To add a new agent to the system:

1. **Define the agent** in `backend/app/agents/agents.py`:

```python
new_agent = Agent(
    role="Your Agent Role",
    goal="What this agent accomplishes",
    backstory="Context and expertise",
    verbose=True,
    llm=llm
)
```

2. **Create a tool** in `backend/app/agents/tools.py`:

```python
@tool("Your Tool Name")
def your_tool(param: str) -> str:
    """Description of what the tool does."""
    # Implementation
    return json.dumps(result)
```

3. **Define a task** in `backend/app/agents/tasks.py`:

```python
new_task = Task(
    description="What to do with {input_variable}",
    expected_output="Description of expected output",
    agent=new_agent,
    tools=[your_tool]
)
```

4. **Add to the pipeline** in `backend/app/services/workflow_service.py`:

```python
exec_new = AgentExecution(
    workflow_id=workflow_id,
    agent_name="Your Agent Name",
    status="running",
)
db.add(exec_new)
await db.commit()

result = your_tool.func(filepath)
# Process result...

exec_new.status = "completed"
exec_new.outputs = {"parsed": result}
exec_new.completed_at = datetime.datetime.utcnow()
await db.commit()
```

5. **Update the frontend** SVG graph in `workspace/[id]/page.tsx` to include the new agent node.
