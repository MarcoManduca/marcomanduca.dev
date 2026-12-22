"""MCP endpoint: the portfolio for AI assistants (public, read-only)."""

import json

from fastapi import APIRouter, Request, Response, status
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse

from src.config import get_settings
from src.mcp.errors import PARSE_ERROR
from src.mcp.protocol import handle_message

router = APIRouter(prefix="/mcp", tags=["mcp"])


@router.post("")
async def post_message(request: Request) -> Response:
    """Answer one MCP message (Streamable HTTP transport, JSON only).

    ``GET`` and ``DELETE`` (event streams, sessions) get the 405 the
    specification asks of a server without them.

    Parameters
    ----------
    request : fastapi.Request
        A JSON-RPC message.

    Returns
    -------
    fastapi.Response
        The JSON-RPC answer, or 202 without a body for a notification.
    """
    # Required by the transport: no other site may call it from a browser.
    origin = request.headers.get("origin")
    if origin is not None and origin not in get_settings().cors_origin_list:
        return Response(status_code=status.HTTP_403_FORBIDDEN)
    try:
        message = json.loads(await request.body())
    except ValueError:
        error = {"code": PARSE_ERROR, "message": "Parse error"}
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content={"jsonrpc": "2.0", "id": None, "error": error},
        )
    # The tools call DynamoDB with blocking clients.
    code, body = await run_in_threadpool(handle_message, message, request.headers)
    if body is None:
        return Response(status_code=code)
    return JSONResponse(status_code=code, content=body)
