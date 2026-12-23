"""Turns a raw A* path into a short route with walking details, using an LLM.

ROUTE_LLM=openai (default) calls the OpenAI API and needs OPENAI_API_KEY.
ROUTE_LLM=claude runs the locally signed-in Claude Code CLI. It is meant for
local testing only and needs the backend to run on the host, not in Docker.
"""
import json
import os
import subprocess
import tempfile

from openai import OpenAI
from pydantic import BaseModel

SYSTEM_PROMPT = (
    "You must simplify the route given in JSON to have maximum 25 points. "
    "Just eliminate points that are not relevant, do not change them. "
    "The first is the longitude and the second is the latitude. "
    "Also add the additional information for walking on the route."
)

CLAUDE_TIMEOUT_SECONDS = 90


class PointJSON(BaseModel):
    lat: str
    long: str


class EstimatedTimeJSON(BaseModel):
    hours: str
    minutes: str


class RouteJSON(BaseModel):
    points: list[PointJSON]
    distance_in_km: str
    estimated_time: EstimatedTimeJSON
    maximum_elevation_degree: str


def simplify_route(points: str) -> RouteJSON:
    provider = os.environ.get("ROUTE_LLM", "openai")
    if provider == "claude":
        return _simplify_with_claude_cli(points)
    if provider == "openai":
        return _simplify_with_openai(points)
    raise ValueError(f"Unknown ROUTE_LLM: {provider!r}")


def _simplify_with_openai(points: str) -> RouteJSON:
    completion = OpenAI().beta.chat.completions.parse(
        model="gpt-4o",
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": points},
        ],
        response_format=RouteJSON,
    )
    return completion.choices[0].message.parsed


def _simplify_with_claude_cli(points: str) -> RouteJSON:
    prompt = (
        SYSTEM_PROMPT
        + " All values are plain numbers written as strings, without units;"
        " hours and minutes are whole numbers."
    )
    result = subprocess.run(
        [
            "claude", "-p",
            "--safe-mode",
            "--strict-mcp-config",
            "--tools", "",
            "--no-session-persistence",
            "--model", os.environ.get("ROUTE_CLAUDE_MODEL", "sonnet"),
            "--system-prompt", prompt,
            "--output-format", "json",
            "--json-schema", json.dumps(RouteJSON.model_json_schema()),
        ],
        input=points,
        capture_output=True,
        text=True,
        timeout=CLAUDE_TIMEOUT_SECONDS,
        cwd=tempfile.gettempdir(),
    )
    if result.returncode != 0:
        raise RuntimeError(f"claude CLI failed: {(result.stderr or result.stdout)[-500:]}")
    output = json.loads(result.stdout)
    if output.get("is_error") or not output.get("structured_output"):
        raise RuntimeError(f"claude CLI returned no route: {str(output.get('result'))[:500]}")
    return RouteJSON.model_validate(output["structured_output"])
