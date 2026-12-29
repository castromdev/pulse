"""Servidor local restrito ao próprio computador."""

import uvicorn
from fastapi.responses import JSONResponse

from pulse.app import app


async def local(scope, receive, send):
    port = scope["server"][1]
    headers = dict(scope["headers"])
    host = headers.get(b"host", b"").decode("latin1")
    permitido = host in (f"127.0.0.1:{port}", f"localhost:{port}")
    origem = headers.get(b"origin", b"").decode("latin1")
    if (
        not permitido
        or (origem and origem != "http://" + host)
        or headers.get(b"sec-fetch-site") == b"cross-site"
        and scope["path"] != "/"
    ):
        return await JSONResponse({"detail": "Use a página local."}, 403)(
            scope, receive, send
        )

    async def enviar(message):
        if message["type"] == "http.response.start":
            message["headers"].extend(
                [
                    (b"x-frame-options", b"DENY"),
                    (b"cache-control", b"no-store"),
                    (
                        b"content-security-policy",
                        b"default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'",
                    ),
                ]
            )
        await send(message)

    await app(scope, receive, enviar)


if __name__ == "__main__":
    uvicorn.run(
        local,
        host="127.0.0.1",
        port=8097,
        lifespan="off",
        ws="none",
        proxy_headers=False,
        access_log=False,
    )
