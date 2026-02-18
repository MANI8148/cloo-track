import os
import json
import re

CLASSIFY_PROMPT = """You are a support ticket triage assistant. Your job is to read a user's support ticket description and classify it.

Return ONLY a valid JSON object with exactly these two fields:
- "category": one of ["billing", "technical", "account", "general"]
- "priority": one of ["low", "medium", "high", "critical"]

Priority guide:
- critical: system down, data loss, security breach, cannot access account at all
- high: major feature broken, significant business impact, payments failing
- medium: partial functionality issue, workaround exists, billing discrepancy
- low: general question, minor UI issue, feature request, cosmetic bug

Category guide:
- billing: invoices, payments, refunds, subscription charges, pricing
- technical: bugs, errors, performance issues, integration problems, API issues
- account: login, password, permissions, profile, 2FA, account access
- general: general questions, feature requests, feedback, how-to questions

Respond with ONLY the JSON object. No explanation, no markdown fences, no extra text.

Support ticket description:
{description}"""


def classify_ticket(description: str) -> dict:
    """
    Call the Anthropic API to classify a ticket description.
    Returns a dict with suggested_category and suggested_priority.
    On any failure, returns None values so the frontend degrades gracefully.
    """
    api_key = os.environ.get("ANTHROPIC_API_KEY") or os.environ.get("LLM_API_KEY", "")
    if not api_key:
        return {"suggested_category": None, "suggested_priority": None, "error": "LLM_API_KEY or ANTHROPIC_API_KEY not configured"}

    try:
        import anthropic

        client = anthropic.Anthropic(api_key=api_key)
        message = client.messages.create(
            model="claude-3-5-haiku-20241022",
            max_tokens=100,
            messages=[
                {
                    "role": "user",
                    "content": CLASSIFY_PROMPT.format(description=description),
                }
            ],
        )

        raw = message.content[0].text.strip()

        # Strip markdown fences if the model wraps in ```json ... ```
        raw = re.sub(r"^```(?:json)?\s*", "", raw)
        raw = re.sub(r"\s*```$", "", raw)

        result = json.loads(raw)

        valid_categories = ["billing", "technical", "account", "general"]
        valid_priorities = ["low", "medium", "high", "critical"]

        category = result.get("category", "").lower()
        priority = result.get("priority", "").lower()

        return {
            "suggested_category": category if category in valid_categories else None,
            "suggested_priority": priority if priority in valid_priorities else None,
        }

    except Exception as exc:
        return {
            "suggested_category": None,
            "suggested_priority": None,
            "error": str(exc),
        }
