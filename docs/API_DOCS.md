# API_DOCS.md — REST API Reference

> Complete API documentation for the ADST backend. All endpoints are prefixed with `/api`.

## Base URL

```
http://localhost:8000/api
```

## Response Format

All endpoints return a standardized JSON wrapper:

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message",
  "error": null
}
```

---

## Endpoints

### 1. Health Check

```
GET /health
```

**Response:**
```json
{
  "status": "ADST backend is operating healthy."
}
```

---

### 2. Upload Dataset

```
POST /api/upload
Content-Type: multipart/form-data
```

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file` | File | Yes | CSV or JSON dataset file |

**Example:**
```bash
curl -X POST http://localhost:8000/api/upload \
  -F "file=@dataset.csv"
```

**Response:**
```json
{
  "success": true,
  "data": {
    "dataset_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
  },
  "message": "Dataset uploaded successfully."
}
```

**What Happens:**
1. File is saved to `uploads/{uuid}.{ext}`
2. `Dataset` record is created in SQLite
3. Returns the dataset UUID for subsequent API calls

---

### 3. Start Analysis

```
POST /api/analyze
Content-Type: application/json
```

**Request Body:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `dataset_id` | string | Yes | UUID of the uploaded dataset |

**Example:**
```bash
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"dataset_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"}'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "workflow_id": "b2c3d4e5-f6a7-8901-bcde-f12345678901",
    "status": "running"
  }
}
```

**What Happens:**
1. `Workflow` record is created (status: `pending`)
2. Pipeline is dispatched as a FastAPI `BackgroundTask`
3. Returns immediately with `workflow_id`
4. Pipeline runs asynchronously (~5-15 seconds)

**Pipeline Stages:**
1. Discovery & Quality Crew (profiling + quality audit)
2. Model Optimization Crew (AutoML training)
3. Visualization & Reporting Crew (reports + charts)
4. Dashboard assets written to database

---

### 4. Get Workflow Status

```
GET /api/workflows/{workflow_id}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `workflow_id` | string | UUID of the workflow |

**Example:**
```bash
curl http://localhost:8000/api/workflows/b2c3d4e5-f6a7-8901-bcde-f12345678901
```

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "completed",
    "completed_agents": [
      "Discovery & Quality Crew",
      "Model Optimization Crew",
      "Visualization & Reporting Crew",
      "Visualization Agent"
    ],
    "pending_agents": []
  }
}
```

**Status Values:**
- `pending` — Workflow created, not yet started
- `running` — Pipeline is executing
- `completed` — All stages finished successfully
- `failed` — An error occurred during execution

---

### 5. Get Agent Status

```
GET /api/agents/{workflow_id}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `workflow_id` | string | UUID of the workflow |

**Example:**
```bash
curl http://localhost:8000/api/agents/b2c3d4e5-f6a7-8901-bcde-f12345678901
```

**Response:**
```json
{
  "success": true,
  "data": {
    "agents": [
      {
        "name": "Discovery & Quality Crew",
        "status": "completed"
      },
      {
        "name": "Model Optimization Crew",
        "status": "completed"
      },
      {
        "name": "Visualization & Reporting Crew",
        "status": "completed"
      },
      {
        "name": "Visualization Agent",
        "status": "completed"
      }
    ]
  }
}
```

**Agent Status Values:**
- `pending` — Not yet started
- `running` — Currently executing
- `completed` — Finished successfully
- `failed` — Error occurred

**Agent Names:**
| Agent | Stage |
|-------|-------|
| `Discovery & Quality Crew` | Profiling + Quality Audit |
| `Model Optimization Crew` | AutoML Training |
| `Visualization & Reporting Crew` | Report Generation |
| `Visualization Agent` | Chart Generation |

---

### 6. Get Dashboard

```
GET /api/dashboard/{dataset_id}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `dataset_id` | string | UUID of the dataset |

**Example:**
```bash
curl http://localhost:8000/api/dashboard/a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "rows": 12500,
      "columns": 14,
      "target": "risk_level",
      "problem_type": "classification"
    },
    "metrics": {
      "accuracy": 0.961
    },
    "charts": [
      {
        "type": "bar",
        "labels": ["XGBoost Classifier", "Random Forest", "Logistic Regression"],
        "data": [0.961, 0.912, 0.845]
      }
    ]
  }
}
```

---

### 7. Get Model Leaderboard

```
GET /api/models/{dataset_id}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `dataset_id` | string | UUID of the dataset |

**Example:**
```bash
curl http://localhost:8000/api/models/a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

**Response:**
```json
{
  "success": true,
  "data": {
    "best_model": {
      "name": "XGBoost Classifier (Ensemble)"
    },
    "leaderboard": [
      {
        "model": "XGBoost Classifier (Ensemble)",
        "score": 0.961,
        "rank": 1
      },
      {
        "model": "Random Forest Classifier",
        "score": 0.912,
        "rank": 2
      },
      {
        "model": "Logistic Regression",
        "score": 0.845,
        "rank": 3
      }
    ]
  }
}
```

---

### 8. Get Reports

```
GET /api/reports/{dataset_id}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `dataset_id` | string | UUID of the dataset |

**Example:**
```bash
curl http://localhost:8000/api/reports/a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

**Response:**
```json
{
  "success": true,
  "data": {
    "technical_report": {
      "content": "# Technical Analysis Report\n\n## 1. Dataset Overview\n..."
    },
    "executive_summary": {
      "content": "## Executive Summary\n\nThe automated data science pipeline..."
    }
  }
}
```

---

### 9. Get Visualizations

```
GET /api/visualizations/{dataset_id}
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `dataset_id` | string | UUID of the dataset |

**Example:**
```bash
curl http://localhost:8000/api/visualizations/a1b2c3d4-e5f6-7890-abcd-ef1234567890
```

**Response:**
```json
{
  "success": true,
  "data": {
    "charts": [
      {
        "id": "correlation_heatmap",
        "title": "Feature Correlation Matrix",
        "type": "heatmap",
        "labels": ["age", "chol", "thalach", "oldpeak"],
        "data": [
          {"x": "age", "y": "age", "v": 1.0},
          {"x": "chol", "y": "age", "v": 0.21}
        ]
      },
      {
        "id": "target_distribution",
        "title": "Class Distribution — risk_level",
        "type": "doughnut",
        "labels": ["1", "0"],
        "data": [7200, 5300],
        "colors": ["rgba(99,102,241,0.75)", "rgba(245,158,11,0.75)"]
      }
    ]
  }
}
```

**Chart Types:**

| Type | Description |
|------|-------------|
| `heatmap` | Correlation matrix with color intensity |
| `doughnut` | Class distribution pie chart |
| `bar` | Vertical bar chart |
| `bar_horizontal` | Horizontal bar chart (feature importance) |
| `bar_grouped` | Grouped bar chart (means by class) |
| `scatter` | Scatter plot (with optional trendline) |
| `scatter_grouped` | Scatter with color-coded groups |
| `violin` | Violin plot with KDE curves |
| `kde` | Kernel Density Estimation overlay |
| `box` | Box plot with statistics |
| `histograms` | Small-multiple histograms |
| `confusion_matrix` | Classification confusion matrix |
| `roc_curve` | Receiver Operating Characteristic |
| `pred_vs_actual` | Predicted vs Actual scatter |
| `line` | Line chart (ECDF) |

---

## Error Handling

### 404 Not Found

```json
{
  "success": false,
  "data": null,
  "error": "Workflow not found."
}
```

### 500 Internal Server Error

```json
{
  "success": false,
  "data": null,
  "error": "Dataset is empty after dropping missing values."
}
```

### Validation Error (FastAPI automatic)

```json
{
  "detail": [
    {
      "loc": ["body", "dataset_id"],
      "msg": "field required",
      "type": "value_error.missing"
    }
  ]
}
```

---

## Typical Workflow

```bash
# 1. Upload dataset
curl -X POST http://localhost:8000/api/upload -F "file=@data.csv"
# → { dataset_id: "abc-123" }

# 2. Start analysis
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"dataset_id": "abc-123"}'
# → { workflow_id: "def-456", status: "running" }

# 3. Poll agent status (repeat until completed)
curl http://localhost:8000/api/agents/def-456
# → { agents: [{name: "...", status: "completed"}, ...] }

# 4. Fetch results
curl http://localhost:8000/api/dashboard/abc-123
curl http://localhost:8000/api/models/abc-123
curl http://localhost:8000/api/reports/abc-123
curl http://localhost:8000/api/visualizations/abc-123
```
