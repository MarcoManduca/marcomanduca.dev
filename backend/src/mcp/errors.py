"""Errors of the MCP endpoint, as JSON-RPC reports them."""

from typing import Any

INVALID_REQUEST = -32600
METHOD_NOT_FOUND = -32601
INVALID_PARAMS = -32602
PARSE_ERROR = -32700
HEADER_MISMATCH = -32020
UNSUPPORTED_VERSION = -32022


class McpError(Exception):
    """A request the protocol answers with an error object.

    Parameters
    ----------
    code : int
        JSON-RPC error code.
    message : str
        What is wrong, for the client's developer.
    http_status : int, optional
        Status of the HTTP response carrying the error.
    data : dict, optional
        Extra fields the specification asks for.
    """

    def __init__(
        self,
        code: int,
        message: str,
        *,
        http_status: int = 200,
        data: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.http_status = http_status
        self.body: dict[str, Any] = {"code": code, "message": message}
        if data is not None:
            self.body["data"] = data


class ToolError(Exception):
    """A tool that could not answer; the assistant reads the message."""
