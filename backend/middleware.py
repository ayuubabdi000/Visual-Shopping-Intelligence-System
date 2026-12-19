"""Production middleware: request size limit, request log and last-resort errors."""

import logging
import time
import uuid

from fastapi import HTTPException
from fastapi.responses import JSONResponse


logger = logging.getLogger("visual_search_api.requests")


class BodySizeLimitMiddleware:
    """Refuse oversized requests while they arrive, before they fill memory or disk."""

    def __init__(self, app, max_bytes: int, detail: str):
        self.app = app
        self.max_bytes = max_bytes
        self.detail = detail

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        declared = dict(scope["headers"]).get(b"content-length", b"")
        if declared.isdigit() and int(declared) > self.max_bytes:
            response = JSONResponse(status_code=413, content={"detail": self.detail})
            return await response(scope, receive, send)

        received = 0

        # Also counts the real bytes: a client may send no Content-Length
        async def limited_receive():
            nonlocal received
            message = await receive()
            received += len(message.get("body", b""))
            if received > self.max_bytes:
                raise HTTPException(status_code=413, detail=self.detail)
            return message

        await self.app(scope, limited_receive, send)


class RequestLogMiddleware:
    """Log one line per request and turn unexpected errors into a clean 500.

    Uploaded photos, file names and query strings are never logged.
    """

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        request_id = uuid.uuid4().hex[:12]
        started = time.perf_counter()
        status = None

        async def logged_send(message):
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
                message["headers"] = [
                    *message["headers"],
                    (b"x-request-id", request_id.encode()),
                    (b"x-content-type-options", b"nosniff"),
                ]
            await send(message)

        try:
            await self.app(scope, receive, logged_send)
        except Exception:
            logger.exception("Unexpected error id=%s path=%s", request_id, scope["path"])
            if status is not None:
                raise  # the response already started and cannot be replaced
            response = JSONResponse(
                status_code=500,
                content={"detail": "Something went wrong. Please try again."},
            )
            await response(scope, receive, logged_send)
        finally:
            logger.info(
                "id=%s method=%s path=%s status=%s duration_ms=%.0f",
                request_id, scope["method"], scope["path"], status,
                (time.perf_counter() - started) * 1000,
            )
