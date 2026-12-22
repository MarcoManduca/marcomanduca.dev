"""Integration tests for the MCP server."""

import json
from collections.abc import Callable
from typing import Any
from urllib.error import URLError

import pytest
from httpx import AsyncClient, Response

pytestmark = pytest.mark.integration

URL = "/api/v1/mcp"
MODERN = "2026-07-28"
META = {
    "io.modelcontextprotocol/protocolVersion": MODERN,
    "io.modelcontextprotocol/clientCapabilities": {},
}


async def call_modern(
    client: AsyncClient,
    method: str,
    params: dict[str, Any] | None = None,
    headers: dict[str, str] | None = None,
) -> Response:
    """Send a request of the stateless protocol, headers included."""
    params = params or {}
    sent = {"MCP-Protocol-Version": MODERN, "Mcp-Method": method}
    if "name" in params:
        sent["Mcp-Name"] = params["name"]
    return await client.post(
        URL,
        json={
            "jsonrpc": "2.0",
            "id": 1,
            "method": method,
            "params": params | {"_meta": META},
        },
        headers=sent | (headers or {}),
    )


async def call_legacy(
    client: AsyncClient, method: str, params: dict[str, Any] | None = None
) -> Response:
    """Send a request of the protocol with a handshake."""
    message = {"jsonrpc": "2.0", "id": 1, "method": method, "params": params or {}}
    return await client.post(URL, json=message)


async def use_tool(
    client: AsyncClient, name: str, arguments: dict[str, Any] | None = None
) -> dict[str, Any]:
    """Call a tool and return its result."""
    response = await call_modern(
        client, "tools/call", {"name": name, "arguments": arguments or {}}
    )
    assert response.status_code == 200
    return response.json()["result"]


def text_of(result: dict[str, Any]) -> str:
    """Return the text of a tool result."""
    return result["content"][0]["text"]


async def test_discover_describes_the_server(public_client: AsyncClient) -> None:
    response = await call_modern(public_client, "server/discover")

    result = response.json()["result"]
    assert result["resultType"] == "complete"
    assert MODERN in result["supportedVersions"]
    assert result["capabilities"] == {"tools": {}}
    assert result["cacheScope"] == "public"


@pytest.mark.parametrize("call", [call_modern, call_legacy])
async def test_both_generations_list_the_read_only_tools(
    public_client: AsyncClient, call: Callable[..., Any]
) -> None:
    response = await call(public_client, "tools/list")

    tools = response.json()["result"]["tools"]
    names = [tool["name"] for tool in tools]
    assert names == ["get_profile", "list_projects", "get_project"]
    assert all(tool["annotations"]["readOnlyHint"] for tool in tools)
    assert tools[2]["inputSchema"]["required"] == ["slug"]


@pytest.mark.parametrize(
    ("requested", "answered"),
    [("2025-06-18", "2025-06-18"), ("1900-01-01", "2025-11-25")],
)
async def test_initialize_agrees_on_a_version(
    public_client: AsyncClient, requested: str, answered: str
) -> None:
    response = await call_legacy(
        public_client, "initialize", {"protocolVersion": requested}
    )

    assert response.json()["result"]["protocolVersion"] == answered
    assert "mcp-session-id" not in response.headers


async def test_ping_and_notifications_are_acknowledged(
    public_client: AsyncClient,
) -> None:
    ping = await call_legacy(public_client, "ping")
    notification = await public_client.post(
        URL, json={"jsonrpc": "2.0", "method": "notifications/initialized"}
    )

    assert ping.json()["result"] == {}
    assert notification.status_code == 202
    assert notification.content == b""


async def test_projects_come_in_one_language_without_drafts(
    public_client: AsyncClient,
    admin_client: AsyncClient,
    project_payload_factory: Callable[..., dict[str, Any]],
) -> None:
    # Arrange
    draft = project_payload_factory(
        title={"it": "Bozza", "en": "Draft"}, status="draft"
    )
    await admin_client.post("/api/v1/projects", json=project_payload_factory())
    await admin_client.post("/api/v1/projects", json=draft)

    # Act
    listed = await use_tool(public_client, "list_projects", {"language": "it"})
    hidden = await use_tool(public_client, "get_project", {"slug": "draft"})

    # Assert
    projects = json.loads(text_of(listed))
    assert [project["title"] for project in projects] == ["Progetto Demo"]
    assert projects[0]["url"] == "https://site.test/it/projects/demo-project"
    assert hidden["isError"] is True


async def test_list_projects_filters_by_area(
    public_client: AsyncClient,
    admin_client: AsyncClient,
    project_payload_factory: Callable[..., dict[str, Any]],
) -> None:
    await admin_client.post("/api/v1/projects", json=project_payload_factory())

    result = await use_tool(public_client, "list_projects", {"area": "ml"})

    assert json.loads(text_of(result)) == []


async def test_get_project_returns_the_write_up(
    public_client: AsyncClient,
    admin_client: AsyncClient,
    project_payload_factory: Callable[..., dict[str, Any]],
) -> None:
    await admin_client.post("/api/v1/projects", json=project_payload_factory())

    result = await use_tool(public_client, "get_project", {"slug": "demo-project"})

    project = json.loads(text_of(result))
    assert project["content_markdown"] == "# Content"
    assert project["brief"]["objective"] == "Objective"
    assert project["metrics"] == [{"value": "3", "label": "services"}]


async def test_profile_is_read_once_from_the_site(
    public_client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Arrange
    urls: list[str] = []

    class Page:
        def __enter__(self) -> "Page":
            return self

        def __exit__(self, *_: object) -> None: ...

        def read(self) -> bytes:
            return "# Chi sono\n\nè qui".encode()

    def fake_urlopen(url: str, timeout: float) -> Page:
        urls.append(url)
        return Page()

    monkeypatch.setattr("src.mcp.profile.urlopen", fake_urlopen)

    # Act
    first = await use_tool(public_client, "get_profile", {"language": "it"})
    second = await use_tool(public_client, "get_profile", {"language": "it"})

    # Assert
    assert text_of(first) == text_of(second) == "# Chi sono\n\nè qui"
    assert urls == ["https://site.test/it/about-me.md"]


async def test_an_unreachable_profile_is_a_tool_error(
    public_client: AsyncClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    def refuse(url: str, timeout: float) -> None:
        raise URLError("refused")

    monkeypatch.setattr("src.mcp.profile.urlopen", refuse)

    result = await use_tool(public_client, "get_profile")

    assert result["isError"] is True
    assert "refused" not in text_of(result)


async def test_wrong_arguments_are_explained_to_the_assistant(
    public_client: AsyncClient,
) -> None:
    result = await use_tool(public_client, "get_project", {"nope": 1})

    assert result["isError"] is True
    assert "slug: Field required" in text_of(result)


async def test_unknown_tool_and_method_are_protocol_errors(
    public_client: AsyncClient,
) -> None:
    tool = await call_modern(public_client, "tools/call", {"name": "delete_all"})
    modern = await call_modern(public_client, "resources/list")
    legacy = await call_legacy(public_client, "resources/list")

    assert tool.json()["error"]["code"] == -32602
    assert (modern.status_code, modern.json()["error"]["code"]) == (404, -32601)
    assert (legacy.status_code, legacy.json()["error"]["code"]) == (200, -32601)


async def test_headers_must_match_the_body(public_client: AsyncClient) -> None:
    response = await call_modern(
        public_client,
        "tools/call",
        {"name": "list_projects"},
        headers={"Mcp-Name": "get_profile"},
    )

    assert response.status_code == 400
    assert response.json()["error"]["code"] == -32020


async def test_a_modern_request_needs_its_metadata(public_client: AsyncClient) -> None:
    response = await public_client.post(
        URL,
        json={"jsonrpc": "2.0", "id": 1, "method": "tools/list"},
        headers={"MCP-Protocol-Version": MODERN, "Mcp-Method": "tools/list"},
    )

    assert response.status_code == 400
    assert response.json()["error"]["code"] == -32602


@pytest.mark.parametrize(
    "params",
    [{}, {"_meta": META | {"io.modelcontextprotocol/protocolVersion": "2999-01-01"}}],
)
async def test_unsupported_versions_learn_the_supported_ones(
    public_client: AsyncClient, params: dict[str, Any]
) -> None:
    response = await public_client.post(
        URL,
        json={"jsonrpc": "2.0", "id": 1, "method": "tools/list", "params": params},
        headers={"MCP-Protocol-Version": "2999-01-01", "Mcp-Method": "tools/list"},
    )

    error = response.json()["error"]
    assert (response.status_code, error["code"]) == (400, -32022)
    assert MODERN in error["data"]["supported"]


@pytest.mark.parametrize("body", ["{", "[]", '{"id": 1}'])
async def test_malformed_messages_are_rejected(
    public_client: AsyncClient, body: str
) -> None:
    response = await public_client.post(URL, content=body)

    assert response.status_code == 400
    assert response.json()["error"]["code"] in (-32700, -32600)


async def test_only_the_site_may_call_it_from_a_browser(
    public_client: AsyncClient,
) -> None:
    message = {"jsonrpc": "2.0", "id": 1, "method": "ping"}

    foreign = await public_client.post(
        URL, json=message, headers={"Origin": "https://evil.test"}
    )
    own = await public_client.post(
        URL, json=message, headers={"Origin": "http://localhost:5173"}
    )

    assert foreign.status_code == 403
    assert own.status_code == 200


async def test_streams_and_sessions_are_not_offered(
    public_client: AsyncClient,
) -> None:
    assert (await public_client.get(URL)).status_code == 405
    assert (await public_client.delete(URL)).status_code == 405
