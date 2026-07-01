from crewai import Task
from app.agents import agents
from app.agents import tools

# --- DISCOVERY TASKS ---
profiling_task = Task(
    description="Analyze the dataset file path '{filepath}' using the Dataset Profiler Tool to extract dimensions, types, and potential target variables.",
    expected_output="JSON data detailing columns, rows, types, and primary target candidates.",
    agent=agents.profiler_agent,
    tools=[tools.dataset_profiler_tool]
)

quality_task = Task(
    description="Analyze the dataset file path '{filepath}' using the Data Quality and Quality Analyst Tool to inspect duplicate rates and anomalies.",
    expected_output="A structured report highlighting missing fields, collinear variables, and outlier counts.",
    agent=agents.quality_agent,
    tools=[tools.data_quality_tool]
)

# --- ANALYSIS & MODEL EVALUATION TASKS ---
modeling_task = Task(
    description="Train baseline models on target column '{target_column}' in file path '{filepath}' using the AutoML Tool under task category '{problem_type}'.",
    expected_output="A ranked leaderboard comparing performance metrics across 3 trained algorithms.",
    agent=agents.ml_engineer_agent,
    tools=[tools.automl_trainer_tool]
)

# --- VISUALIZATION & REPORTING TASKS ---
visualization_task = Task(
    description="Generate clean Chart.js configuration data payloads to represent the model ranking outcomes: {modeling_results}.",
    expected_output="Clean JSON containing chart types, labels, datasets, and layout width instructions.",
    agent=agents.visualization_agent
)

reporting_task = Task(
    description="Create a technical markdown writeup and brief executive overview summarizing these results: {modeling_results}.",
    expected_output="A JSON structure holding clean technical report and executive summary blocks.",
    agent=agents.report_writer_agent
)