# Create get_llm utility first to prevent import circularity
from crewai import Crew, Process
from langchain_groq import ChatGroq
from langchain_google_genai import ChatGoogleGenerativeAI
from app.core.config import settings

def get_llm():
    if settings.GROQ_API_KEY:
        return ChatGroq(api_key=settings.GROQ_API_KEY, model="llama3-70b-8192")
    elif settings.GEMINI_API_KEY:
        return ChatGoogleGenerativeAI(google_api_key=settings.GEMINI_API_KEY, model="gemini-1.5-pro")
    else:
         raise ValueError("Missing active LLM keys in environment.")


class ADSTOrchestrator:
    @staticmethod
    def run_discovery_crew(filepath: str) -> dict:
        from app.agents import agents, tasks
        
        crew = Crew(
            agents=[agents.profiler_agent, agents.quality_agent],
            tasks=[tasks.profiling_task, tasks.quality_task],
            process=Process.sequential,
            verbose=True
        )
        
        raw_result = crew.kickoff(inputs={"filepath": filepath})
        return raw_result.raw

    @staticmethod
    def run_modeling_crew(filepath: str, problem_type: str, target_column: str) -> dict:
        from app.agents import agents, tasks
        
        crew = Crew(
            agents=[agents.ml_engineer_agent],
            tasks=[tasks.modeling_task],
            process=Process.sequential,
            verbose=True
        )
        
        raw_result = crew.kickoff(inputs={
            "filepath": filepath,
            "problem_type": problem_type,
            "target_column": target_column
        })
        return raw_result.raw

    @staticmethod
    def run_reporting_crew(modeling_results: str) -> dict:
        from app.agents import agents, tasks
        
        crew = Crew(
            agents=[agents.visualization_agent, agents.report_writer_agent],
            tasks=[tasks.visualization_task, tasks.reporting_task],
            process=Process.sequential,
            verbose=True
        )
        
        raw_result = crew.kickoff(inputs={"modeling_results": modeling_results})
        return raw_result.raw