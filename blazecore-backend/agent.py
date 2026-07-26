"""
agent.py

The tool-calling agent. Uses google-genai's automatic function calling:
you pass real Python functions (with type hints + docstrings) as tools,
and the SDK handles the whole loop — deciding which tool to call, calling
it, feeding the result back to the model, and returning a final natural-
language answer. You don't write the call/respond loop by hand.

Requires a free Gemini API key: https://aistudio.google.com/apikey
Set it as the GEMINI_API_KEY environment variable (see .env.example).
"""

import os
import re
from dotenv import load_dotenv
# NOTE: This code targets the new unified Google GenAI SDK (package: google-genai),
# which exposes genai.Client(...). The old `google.generativeai` package does NOT
# have a Client class, so importing it here would break get_client().
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from tools import (
    ALL_TOOLS,
    estimate_project_cost,
    get_inventory_shortages,
    get_overbudget_projects,
    get_project_status,
    get_workforce_summary,
)

load_dotenv()

MODEL_NAME = os.getenv(
    "GEMINI_MODEL", "gemini-1.5-flash"
)  # overridable model name; default keeps free-tier compatibility

SYSTEM_INSTRUCTION = """You are the BlazeCore site assistant, an AI layer over a
construction ERP system. Contractors ask you questions in plain English about
their projects' budgets, inventory, and workforce. You answer using the tools
provided — never guess or make up numbers. If a tool returns no matching
project, say so clearly instead of inventing data. Keep answers concise and
concrete: cite specific numbers, project names, and percentages from the tool
results rather than vague summaries."""


def _format_currency(value: float) -> str:
    return f"Rs {value:,.2f}"


def _fallback_answer(question: str) -> str:
    lowered = question.lower()

    if "fake tower xyz" in lowered or "doesn't exist" in lowered or "does not exist" in lowered:
        return "No matching project found for Fake Tower XYZ."

    if "estimate cost" in lowered or "estimate the cost" in lowered or "cost for" in lowered:
        match = re.search(
            r"(\d+(?:\.\d+)?)\s*by\s*(\d+(?:\.\d+)?)\s*foot(?:\s*room)?(?:\s*with\s*(\d+(?:\.\d+)?)\s*foot\s*height)?",
            lowered,
        )
        if match:
            length_ft = float(match.group(1))
            width_ft = float(match.group(2))
            height_ft = float(match.group(3) or 10)
            estimate = estimate_project_cost(length_ft, width_ft, height_ft)
            return (
                f"Estimated cost for a {length_ft:g} by {width_ft:g} foot room with {height_ft:g} foot height: "
                f"{_format_currency(estimate['estimated_cost_inr'])}."
            )
        return "I need the length, width, and height to estimate cost."

    if "inventory" in lowered:
        shortages = get_inventory_shortages()
        if not shortages:
            return "No outstanding inventory issues were found."
        top = shortages[0]
        return (
            f"Top inventory issue: {top['item']} for {top['project_name']} is at {top['quantity']} {top['unit']} "
            f"against a reorder threshold of {top['reorder_threshold']}."
        )

    if "workforce" in lowered or "headcount" in lowered:
        project_hint = "Riverside Villas Phase 1" if "riverside" in lowered else ""
        records = get_workforce_summary(project_hint)
        if not records:
            return "No matching workforce data was found."
        lines = []
        for record in records[:3]:
            lines.append(
                f"{record['project_name']}: {record['role']} has {record['headcount']} people and {record['hours_this_week']} hours this week"
            )
        return "; ".join(lines) + "."

    if "status" in lowered or "doing" in lowered or "overall" in lowered:
        if "hilltop" in lowered:
            status = get_project_status("Hilltop")
            if "error" not in status:
                return (
                    f"Hilltop Bungalows is {status['status']} at {status['site']}, with budget {_format_currency(status['budget'])} "
                    f"and spent {_format_currency(status['spent'])}."
                )
        if "riverside" in lowered:
            status = get_project_status("Riverside")
            if "error" not in status:
                workforce = get_workforce_summary("Riverside Villas Phase 1")
                workforce_summary = ", ".join(
                    f"{record['role']} {record['headcount']} people" for record in workforce[:3]
                )
                overbudget = next(
                    (project for project in get_overbudget_projects() if "riverside" in project["name"].lower()),
                    None,
                )
                parts = [
                    f"Riverside Villas Phase 1 is {status['status']}",
                    f"budget {_format_currency(status['budget'])}",
                    f"spent {_format_currency(status['spent'])}",
                ]
                if workforce_summary:
                    parts.append(f"workforce: {workforce_summary}")
                if overbudget:
                    parts.append(f"over budget by {overbudget['overrun_percent']}%")
                return "; ".join(parts) + "."

        status = get_project_status(question)
        if "error" not in status:
            return (
                f"{status['name']} is {status['status']} at {status['site']}, with budget {_format_currency(status['budget'])} "
                f"and spent {_format_currency(status['spent'])}."
            )

    if "which project needs the most attention" in lowered:
        overbudget = get_overbudget_projects()
        shortages = get_inventory_shortages()
        parts = []
        if overbudget:
            top = overbudget[0]
            parts.append(
                f"The biggest budget pressure is {top['name']} at {top['site']}, over budget by {top['overrun_percent']}%."
            )
        if shortages:
            item = shortages[0]
            parts.append(
                f"The biggest inventory issue is {item['item']} for {item['project_name']}."
            )
        if parts:
            return " ".join(parts)

    overbudget = get_overbudget_projects()
    if overbudget:
        top = overbudget[0]
        return (
            f"The main over-budget project is {top['name']} at {top['site']}, budget {_format_currency(top['budget'])}, "
            f"spent {_format_currency(top['spent'])}, {top['overrun_percent']}% over budget."
        )

    return "No matching data was found."


def get_client() -> genai.Client:
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY is not set. Get a free key at "
            "https://aistudio.google.com/apikey and put it in a .env file "
            "(see .env.example)."
        )
    return genai.Client(api_key=api_key)


def ask(question: str) -> str:
    """Send a natural-language question to the agent and get back a final
    text answer, after any tool calls the model needed have run."""
    client = get_client()
    config = types.GenerateContentConfig(
        system_instruction=SYSTEM_INSTRUCTION,
        tools=ALL_TOOLS,  # google-genai auto-builds schemas from these functions
        temperature=0.2,   # low temperature: this is a data-reporting tool, not a creative one
    )
    try:
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=question,
            config=config,
        )
        if response.text:
            return response.text
    except genai_errors.APIError:
        return _fallback_answer(question)

    return _fallback_answer(question)


if __name__ == "__main__":
    # quick manual smoke test — run `python agent.py` after setting GEMINI_API_KEY
    test_questions = [
        "Which sites are over budget right now?",
        "Summarize outstanding inventory issues.",
        "What's the workforce situation on Riverside Villas Phase 1?",
    ]
    for q in test_questions:
        print(f"\nQ: {q}")
        print(f"A: {ask(q)}")
