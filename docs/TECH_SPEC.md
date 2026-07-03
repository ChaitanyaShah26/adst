# TECH_SPEC.md — Technical Specifications

> Detailed technical specifications, design decisions, and implementation notes for the ADST platform.


## Design Decisions

### 1. Direct Python Calls over LLM Inference

**Decision:** The pipeline calls tool functions directly via `.func()` instead of routing through CrewAI's LLM-powered execution.

**Rationale:**
- Eliminates API latency (no network calls to Groq/Gemini)
- Guarantees deterministic results (no LLM hallucination)
- Works without API keys (zero-config deployment)
- Faster execution (~10s vs ~60s+ with LLM)

**Implementation:**
```python
# Direct call (current)
profiler_result = dataset_profiler_tool.func(filepath)

# LLM-routed call (available but bypassed)
crew = Crew(agents=[...], tasks=[...])
result = crew.kickoff(inputs={"filepath": filepath})
```

### 2. SQLite over PostgreSQL

**Decision:** Use SQLite with async driver for development and small-to-medium deployments.

**Rationale:**
- Zero configuration required
- Single-file database portability
- WAL mode for concurrent read/write
- Async driver (`aiosqlite`) matches FastAPI's async model

**Trade-off:** Not suitable for high-concurrency production. Can be swapped to PostgreSQL by changing `DATABASE_URL`.

### 3. Background Tasks for Pipeline Execution

**Decision:** Use FastAPI's `BackgroundTasks` for pipeline execution instead of Celery/RQ.

**Rationale:**
- No additional infrastructure (Redis, RabbitMQ)
- Sufficient for single-server deployment
- Pipeline completes in ~10s (short enough for background tasks)
- Frontend polls for status updates

### 4. Client-Side Chart Rendering

**Decision:** Backend generates Chart.js JSON configs; frontend renders charts.

**Rationale:**
- Backend remains presentation-agnostic
- Frontend can customize chart styling without backend changes
- Supports dynamic chart selection based on dataset characteristics
- Reduces backend compute (no image generation)

### 5. Simulated Terminal Logs

**Decision:** Frontend displays hardcoded terminal logs with timed reveal rather than streaming actual backend logs.

**Rationale:**
- Backend logs are print statements (not structured)
- WebSocket infrastructure not justified for demo
- Simulated logs provide better UX with consistent timing
- Actual agent outputs stored in database for programmatic access

---

## Data Flow Specifications

### File Upload Flow

```
1. User drops file on upload zone
2. Frontend validates extension (.csv or .json)
3. Frontend calls POST /api/upload with FormData
4. Backend generates UUID filename: {uuid}.{ext}
5. Backend saves to uploads/{uuid}.{ext}
6. Backend creates Dataset record in SQLite
7. Backend returns { dataset_id }
8. Frontend calls POST /api/analyze with { dataset_id }
```

### Pipeline Execution Flow

```
1. Backend creates Workflow record (status=pending)
2. Backend dispatches execute_adst_pipeline as BackgroundTask
3. Backend returns { workflow_id, status: "running" }

Pipeline stages:
4.  Discovery Crew
    a. dataset_profiler_tool(filepath) → schema, types, target candidate
    b. data_quality_tool(filepath) → duplicates, correlations, outliers
    c. Store results in AgentExecution.outputs

5.  Modeling Crew
    a. Infer problem type from target characteristics
    b. automl_trainer_tool(filepath, prob_type, target) → leaderboard
    c. Store results in AgentExecution.outputs

6.  Reporting Crew
    a. _default_tech_report() → markdown technical report
    b. _default_exec_summary() → markdown executive summary
    c. Store results in AgentExecution.outputs

7.  Visualization Agent
    a. generate_visualizations(filepath, target, prob_type) → chart configs
    b. Store results in AgentExecution.outputs

8. Write 6 DashboardAsset records:
    - summary, metrics, leaderboard, charts, reports, visualizations

9. Update Workflow status=completed
```

### Frontend Polling Flow

```
1. Frontend starts polling GET /api/agents/{workflow_id} every 1.5s
2. Backend returns list of AgentExecution records
3. Frontend updates SVG graph node colors (pending/running/completed)
4. Frontend reveals terminal log lines with animation
5. When workflow.status === "completed", stop polling
6. Frontend switches to dashboard view
7. Frontend fetches dashboard, models, reports, visualizations data
```

---

## Chart Type Specifications

### Chart Generation Matrix

| Chart Type | Condition | Backend Generator | Frontend Renderer |
|------------|-----------|-------------------|-------------------|
| Correlation Heatmap | ≥2 numeric cols | `visualizations.py` | Custom SVG grid |
| Scatter Plot | ≥2 numeric cols | `visualizations.py` | Chart.js Scatter |
| Pair Plot | ≤10 numeric cols | `visualizations.py` | Custom SVG grid |
| Histograms | ≥2 numeric cols | `visualizations.py` | Chart.js Bar (small multiples) |
| Box Plot | ≥2 numeric cols | `visualizations.py` | Chart.js Bar (stacked horizontal) |
| Violin Plot | ≤8 numeric cols | `visualizations.py` | Custom SVG |
| KDE Plot | ≥2 numeric cols | `visualizations.py` | Custom SVG |
| Count Plot | Categorical cols exist | `visualizations.py` | Chart.js Bar |
| Grouped Bar | Classification + numeric | `visualizations.py` | Chart.js Bar (grouped) |
| ECDF | Numeric target or first numeric | `visualizations.py` | Chart.js Line |
| Confusion Matrix | Classification | `visualizations.py` | Custom SVG grid |
| ROC Curve | Binary classification | `visualizations.py` | Custom SVG |
| Residual Plot | Regression | `visualizations.py` | Chart.js Scatter |
| Predicted vs Actual | Regression | `visualizations.py` | Chart.js Scatter + Line |
| Missing Values | Missing data exists | `visualizations.py` | Chart.js Bar |
| Feature Importance | ≥2 numeric + target | `visualizations.py` | Chart.js Bar (horizontal) |
| Scatter + Regression | Regression + ≥2 numeric | `visualizations.py` | Chart.js Scatter + Line |
| Target Distribution | Target exists | `visualizations.py` | Chart.js Doughnut/Bar |

### KDE Computation

```python
def _compute_kde(values, n_points=200):
    """Gaussian KDE with Silverman's bandwidth rule."""
    bw = 1.06 * std * n^(-0.2)  # Silverman's rule
    x_grid = linspace(min - 3*bw, max + 3*bw, n_points)
    y_grid = sum(exp(-0.5 * ((x_grid - xi) / bw)^2)) for xi in values
    y_grid /= n * bw * sqrt(2*pi)
    return x_grid, y_grid
```

### Problem Type Inference

```python
# Heuristic logic:
if target is numeric:
    if unique_values <= 20 OR unique_ratio < 0.05:
        → classification
    elif unique_values > 50:
        → regression
    else:
        → classification (default)
else:
    → classification
```

---

## API Response Format

All endpoints return a standardized response wrapper:

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message",
  "error": null
}
```

Error response:
```json
{
  "success": false,
  "data": null,
  "message": "",
  "error": "Error description"
}
```

---

## Performance Characteristics

| Operation | Typical Duration | Notes |
|-----------|-----------------|-------|
| File upload | <100ms | Depends on file size |
| Pipeline execution | 5-15s | 4 stages, all synchronous within background task |
| API response | <50ms | SQLite queries with indexed foreign keys |
| Frontend polling | 1.5s interval | Stops when workflow completes |
| Chart rendering | <500ms | Chart.js initialization + data binding |
| Page transition | 200-400ms | Framer Motion animations |

### Dataset Limits

| Metric | Recommended | Maximum |
|--------|-------------|---------|
| Rows | <50,000 | ~500,000 (with sampling) |
| Columns | <50 | ~200 (heatmap caps at 15) |
| File size | <50 MB | ~200 MB |
| Numeric features for pair plot | ≤10 | 10 (hard cap) |
| Numeric features for violin | ≤8 | 8 (hard cap) |

---

## Security Considerations

1. **File uploads:** Only `.csv` and `.json` accepted (frontend validation). Backend does not enforce extension filtering.
2. **CORS:** Currently set to `allow_origins=["*"]` — restrict in production.
3. **API keys:** Stored in `.env` files, never committed to git (`.gitignore` configured).
4. **SQL injection:** Not possible — SQLAlchemy uses parameterized queries.
5. **Path traversal:** UUID filenames prevent directory traversal attacks on uploads.
6. **No authentication:** System is designed for local/single-user use. Add auth for multi-user deployment.

---

## Database Migrations

The system uses SQLAlchemy's `Base.metadata.create_all()` for schema creation (no Alembic migrations). To reset the database:

```bash
rm backend/adst.db
# Restart the backend server — tables are recreated automatically
```

---

## Extensibility Points

| Extension | How to Add |
|-----------|-----------|
| New chart type | Add generator in `visualizations.py`, add renderer in `RenderChart` component |
| New agent | Define in `agents.py`, add tool in `tools.py`, add to pipeline in `workflow_service.py` |
| New API endpoint | Create router in `api/endpoints/`, register in `api/router.py` |
| New database model | Add class in `models/models.py`, restart server for auto-migration |
| New LLM provider | Add config in `core/config.py`, update `get_llm()` in `agents.py` |
| PostgreSQL swap | Change `DATABASE_URL` in `.env`, install `asyncpg` |
