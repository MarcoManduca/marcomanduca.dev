"""The Model Context Protocol, as far as three read-only tools need it.

Hand-written rather than the official SDK: the server keeps no state and only
answers JSON, while the SDK would add about ten packages and its import time
to every cold start.

Two generations of clients are served, both without sessions:

- **2026-07-28** and later: no handshake; every request carries its protocol
  version in ``params._meta`` and repeats version, method and tool name in
  the HTTP headers;
- **2025-03-26 to 2025-11-25**: an ``initialize`` handshake first. The session
  id is optional there, so none is issued.
"""

from collections.abc import Mapping
from typing import Any

from src.mcp.errors import (
    HEADER_MISMATCH,
    INVALID_PARAMS,
    INVALID_REQUEST,
    METHOD_NOT_FOUND,
    UNSUPPORTED_VERSION,
    McpError,
)
from src.mcp.tools import call_tool, list_tools

MODERN_VERSION = "2026-07-28"
LEGACY_VERSIONS = ("2025-11-25", "2025-06-18", "2025-03-26")
SUPPORTED_VERSIONS = [MODERN_VERSION, *LEGACY_VERSIONS]

VERSION_HEADER = "mcp-protocol-version"
_METHOD_HEADER = "mcp-method"
_NAME_HEADER = "mcp-name"
_META = "io.modelcontextprotocol/"
_SERVER_INFO = {"name": "marcomanduca.dev", "version": "1.0.0"}
_CAPABILITIES: dict[str, Any] = {"tools": {}}
_INSTRUCTIONS = (
    "Marco Manduca's portfolio, straight from marcomanduca.dev. Start from "
    "get_profile for the CV and list_projects for the work."
)
# The tools change with a deploy, not with the content.
_CACHE = {"ttlMs": 3_600_000, "cacheScope": "public"}


def handle_message(
    message: Any, headers: Mapping[str, str]
) -> tuple[int, dict[str, Any] | None]:
    """Answer one JSON-RPC message.

    Parameters
    ----------
    message : Any
        The decoded request body.
    headers : Mapping[str, str]
        HTTP headers, looked up in lower case.

    Returns
    -------
    tuple[int, dict or None]
        HTTP status and JSON body; no body for a notification.
    """
    request_id = message.get("id") if isinstance(message, dict) else None
    try:
        method, params = _parse(message)
        if "id" not in message:
            return 202, None
        result = _dispatch(method, params, headers)
    except McpError as error:
        body = {"jsonrpc": "2.0", "id": request_id, "error": error.body}
        return error.http_status, body
    return 200, {"jsonrpc": "2.0", "id": request_id, "result": result}


def _parse(message: Any) -> tuple[str, dict[str, Any]]:
    """Check the JSON-RPC envelope; batches are not part of the protocol."""
    if isinstance(message, dict) and message.get("jsonrpc") == "2.0":
        method, params = message.get("method"), message.get("params", {})
        if isinstance(method, str) and isinstance(params, dict):
            return method, params
    raise McpError(INVALID_REQUEST, "Not a JSON-RPC 2.0 request.", http_status=400)


def _dispatch(
    method: str, params: dict[str, Any], headers: Mapping[str, str]
) -> dict[str, Any]:
    """Route a request to the generation of the protocol it speaks."""
    meta = params.get("_meta")
    meta = meta if isinstance(meta, dict) else {}
    announced = headers.get(VERSION_HEADER)
    is_modern = f"{_META}protocolVersion" in meta or announced == MODERN_VERSION
    if is_modern:
        _check_modern(method, params, meta, headers)
        return _modern_result(method, params)
    if announced is not None and announced not in LEGACY_VERSIONS:
        raise _unsupported(announced)
    return _legacy_result(method, params)


def _unsupported(requested: Any) -> McpError:
    """Build the error that tells a client which versions it can use."""
    return McpError(
        UNSUPPORTED_VERSION,
        "Unsupported protocol version",
        http_status=400,
        data={"supported": SUPPORTED_VERSIONS, "requested": requested},
    )


def _check_modern(
    method: str,
    params: dict[str, Any],
    meta: dict[str, Any],
    headers: Mapping[str, str],
) -> None:
    """Validate what every 2026-07-28 request must carry."""
    version = meta.get(f"{_META}protocolVersion")
    if not isinstance(version, str) or not isinstance(
        meta.get(f"{_META}clientCapabilities"), dict
    ):
        raise McpError(
            INVALID_PARAMS,
            "_meta needs protocolVersion and clientCapabilities.",
            http_status=400,
        )
    expected = {VERSION_HEADER: version, _METHOD_HEADER: method}
    if method == "tools/call":
        expected[_NAME_HEADER] = params.get("name")
    for name, value in expected.items():
        if headers.get(name) != value:
            raise McpError(
                HEADER_MISMATCH,
                f"Header mismatch: {name} does not match the body.",
                http_status=400,
            )
    if version != MODERN_VERSION:
        raise _unsupported(version)


def _modern_result(method: str, params: dict[str, Any]) -> dict[str, Any]:
    """Answer a request of the stateless protocol."""
    if method == "server/discover":
        result = {
            "supportedVersions": SUPPORTED_VERSIONS,
            "capabilities": _CAPABILITIES,
            "instructions": _INSTRUCTIONS,
        } | _CACHE
    elif method == "tools/list":
        result = {"tools": list_tools()} | _CACHE
    elif method == "tools/call":
        result = call_tool(params.get("name"), params.get("arguments"))
    else:
        raise McpError(METHOD_NOT_FOUND, "Method not found", http_status=404)
    return result | {
        "resultType": "complete",
        "_meta": {f"{_META}serverInfo": _SERVER_INFO},
    }


def _legacy_result(method: str, params: dict[str, Any]) -> dict[str, Any]:
    """Answer a request of the protocol with a handshake."""
    if method == "initialize":
        requested = params.get("protocolVersion")
        return {
            # An unknown version is answered with one the client may accept.
            "protocolVersion": requested
            if requested in LEGACY_VERSIONS
            else LEGACY_VERSIONS[0],
            "capabilities": _CAPABILITIES,
            "serverInfo": _SERVER_INFO,
            "instructions": _INSTRUCTIONS,
        }
    if method == "ping":
        return {}
    if method == "tools/list":
        return {"tools": list_tools()}
    if method == "tools/call":
        return call_tool(params.get("name"), params.get("arguments"))
    raise McpError(METHOD_NOT_FOUND, "Method not found")
