"""The tools an assistant can call: public, read-only views of the site."""

import json
from collections.abc import Callable
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from src.config import get_settings
from src.mcp.errors import INVALID_PARAMS, McpError, ToolError
from src.mcp.profile import read_profile
from src.schemas.project import ProjectCard, ProjectResponse
from src.schemas.project_taxonomy import ProjectArea
from src.services.errors import NotFoundError
from src.services.project_service import get_project_service

# What a text answer has no use for: images, page layout, internal fields.
_CARD_FIELDS = {"slug", "title", "description", "areas", "context", "technologies"}
_PROJECT_FIELDS = _CARD_FIELDS | {
    "brief",
    "metrics",
    "topics",
    "links",
    "license",
    "content_markdown",
}


class _Arguments(BaseModel):
    """Arguments every tool takes."""

    model_config = ConfigDict(extra="forbid")

    language: Literal["en", "it"] = Field(
        default="en", description="Language of the texts."
    )


class _ListArguments(_Arguments):
    area: ProjectArea | None = Field(
        default=None, description="Only the projects of this field."
    )


class _ProjectArguments(_Arguments):
    slug: str = Field(
        min_length=1, max_length=200, description="A slug from list_projects."
    )


def _localize(value: Any, language: str) -> Any:
    """Replace every bilingual text with the one in ``language``."""
    if isinstance(value, dict):
        if value.keys() == {"it", "en"}:
            return value[language] or value["en"]
        return {key: _localize(item, language) for key, item in value.items()}
    if isinstance(value, list):
        return [_localize(item, language) for item in value]
    return value


def _page_url(slug: str, language: str) -> str:
    """Return the address of a project's page."""
    prefix = "/it" if language == "it" else ""
    return f"{get_settings().site_url}{prefix}/projects/{slug}"


def _present(model: BaseModel, fields: set[str], language: str) -> dict[str, Any]:
    """Dump the chosen fields of a project in one language, with its URL."""
    data = _localize(model.model_dump(mode="json", include=fields), language)
    return data | {"url": _page_url(data["slug"], language)}


def _get_profile(arguments: _Arguments) -> str:
    return read_profile(arguments.language)


def _list_projects(arguments: _ListArguments) -> str:
    cards = get_project_service().list_projects(area=arguments.area)
    projects = [
        _present(ProjectCard.model_validate(card), _CARD_FIELDS, arguments.language)
        for card in cards
    ]
    return json.dumps(projects, ensure_ascii=False)


def _get_project(arguments: _ProjectArguments) -> str:
    try:
        item = get_project_service().get_project(arguments.slug)
    except NotFoundError as error:
        raise ToolError(f"{error} list_projects gives the valid slugs.") from error
    project = ProjectResponse.model_validate(item)
    return json.dumps(
        _present(project, _PROJECT_FIELDS, arguments.language), ensure_ascii=False
    )


class _Tool(BaseModel):
    """A tool's public description and the code behind it."""

    title: str
    description: str
    arguments: type[_Arguments]
    run: Callable[[Any], str]


_TOOLS = {
    "get_profile": _Tool(
        title="Marco Manduca's CV",
        description=(
            "Marco Manduca's professional profile: bio, work experience, "
            "education and skills, as Markdown."
        ),
        arguments=_Arguments,
        run=_get_profile,
    ),
    "list_projects": _Tool(
        title="Projects",
        description=(
            "Marco Manduca's published projects with their fields and "
            "technologies. Use get_project for the details of one."
        ),
        arguments=_ListArguments,
        run=_list_projects,
    ),
    "get_project": _Tool(
        title="Project details",
        description=(
            "One project in full: goal, main difficulty, results, key numbers, "
            "links and the whole write-up."
        ),
        arguments=_ProjectArguments,
        run=_get_project,
    ),
}


def list_tools() -> list[dict[str, Any]]:
    """Describe the tools, always in the same order.

    Returns
    -------
    list[dict[str, Any]]
        One MCP ``Tool`` object per tool.
    """
    return [
        {
            "name": name,
            "title": tool.title,
            "description": tool.description,
            "inputSchema": tool.arguments.model_json_schema(),
            "annotations": {"readOnlyHint": True, "openWorldHint": False},
        }
        for name, tool in _TOOLS.items()
    ]


def call_tool(name: Any, arguments: Any) -> dict[str, Any]:
    """Run a tool.

    Parameters
    ----------
    name : Any
        Tool name, as received.
    arguments : Any
        Tool arguments, as received (``None`` for none).

    Returns
    -------
    dict[str, Any]
        MCP ``CallToolResult``. Wrong arguments and failures are results
        with ``isError``, so the assistant can read them and retry.

    Raises
    ------
    McpError
        When no tool has that name.
    """
    tool = _TOOLS.get(name) if isinstance(name, str) else None
    if tool is None:
        raise McpError(INVALID_PARAMS, "Unknown tool.")
    try:
        text = tool.run(tool.arguments.model_validate(arguments or {}))
    except ValidationError as error:
        details = "; ".join(
            f"{'.'.join(map(str, issue['loc'])) or 'arguments'}: {issue['msg']}"
            for issue in error.errors()
        )
        return _tool_result(f"Invalid arguments: {details}", is_error=True)
    except ToolError as error:
        return _tool_result(str(error), is_error=True)
    return _tool_result(text)


def _tool_result(text: str, *, is_error: bool = False) -> dict[str, Any]:
    """Wrap a text as a ``CallToolResult``."""
    return {"content": [{"type": "text", "text": text}], "isError": is_error}
