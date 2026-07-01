from crewai import Agent, LLM
from app.core.config import settings


def get_llm() -> LLM:
    """Returns a native CrewAI LLM instance matching the available keys."""
    if settings.GROQ_API_KEY:
        return LLM(
            model="groq/llama3-70b-8192",
            api_key=settings.GROQ_API_KEY
        )
    elif settings.GEMINI_API_KEY:
        return LLM(
            model="gemini/gemini-1.5-pro",
            api_key=settings.GEMINI_API_KEY
        )
    else:
        raise ValueError("Neither GROQ_API_KEY nor GEMINI_API_KEY is configured in your environment.")


# Instantiate LLM once using the native CrewAI wrapper
llm = get_llm()

# --- DISCOVERY TEAM ---
profiler_agent = Agent(
    role="Dataset Profiling Specialist",
    goal="Parse schema shapes, column layouts, types, and identify potential analytical targets.",
    backstory="You are an expert schema metadata parser who translates raw structural attributes into actionable datasets.",
    verbose=True,
    llm=llm
)

quality_agent = Agent(
    role="Data Quality Auditor",
    goal="Inspect datasets for missing cells, row duplications, and highly collinear structures.",
    backstory="You are an auditor focused on dirty data detection, outlining inconsistencies before engineering begins.",
    verbose=True,
    llm=llm
)

# --- ANALYSIS & MODELING TEAM ---
eda_agent = Agent(
    role="Exploratory Data Scientist",
    goal="Determine variable correlations, structural shapes, and identify anomaly/outlier bounds.",
    backstory="You are a data explorer who unearths patterns, visual trends, and variable co-dependencies.",
    verbose=True,
    llm=llm
)

ml_engineer_agent = Agent(
    role="Local Machine Learning Engineer",
    goal="Train regression, classification, or clustering pipelines to establish baseline performance metrics.",
    backstory="You build, execute, and test algorithmic models locally to find optimal performance metrics.",
    verbose=True,
    llm=llm
)

# --- VISUALIZATION & REPORTING TEAM ---
visualization_agent = Agent(
    role="Frontend Analytics UI Architect",
    goal="Design optimal layout placement strategies and structure payload models for frontend Chart.js rendering.",
    backstory="You bridge Python metrics and browser UIs, generating minimal, clean configuration structures for components.",
    verbose=True,
    llm=llm
)

report_writer_agent = Agent(
    role="Business Intelligence Director",
    goal="Compose comprehensive technical markdown documentation and high-level executive briefs.",
    backstory="You translate complicated statistical outputs and predictive metrics into readable reports.",
    verbose=True,
    llm=llm
)