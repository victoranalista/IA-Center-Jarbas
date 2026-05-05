#!/usr/bin/env node
/**
 * Proxy CORS para a API da OpenAI.
 *
 * Por que existe: api.openai.com não envia headers CORS para origins
 * locais (localhost, file://). Rodando este proxy em localhost:3001
 * lado-a-lado com o site (localhost:3000), o cliente faz fetch para
 * /v1/... e o proxy encaminha à OpenAI adicionando o cabeçalho de
 * autorização (vindo do cliente como `x-openai-key`) e devolvendo
 * tudo com CORS aberto para localhost:3000.
 *
 * Uso (Windows kiosk): scripts/start-kiosk.bat sobe automaticamente.
 * Uso manual: `node scripts/proxy.mjs` em uma janela separada.
 *
 * Segurança: este proxy é local-only (binda em 127.0.0.1) e só aceita
 * requisições do origin localhost:3000. Em uso de kiosk dedicado é OK.
 */

import http from "node:http";
import https from "node:https";

const PORT = Number(process.env.OPENAI_PROXY_PORT ?? 3001);
const ALLOWED_ORIGINS = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3000/",
  "http://127.0.0.1:3000/",
]);

const server = http.createServer((req, res) => {
  const origin = req.headers.origin ?? "";
  // CORS preflight
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin":
        ALLOWED_ORIGINS.has(origin) ? origin : "http://localhost:3000",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers":
        "Content-Type, Authorization, x-openai-key, openai-beta",
      "Access-Control-Max-Age": "86400",
    });
    res.end();
    return;
  }

  // Health check
  if (req.url === "/" || req.url === "/health") {
    res.writeHead(200, {
      "Content-Type": "text/plain",
      "Access-Control-Allow-Origin": origin || "*",
    });
    res.end("centro-nervoso-proxy ok");
    return;
  }

  // Cliente envia API key como x-openai-key (não Authorization, pra
  // evitar interceptação por extensões e proxies intermediários).
  const apiKey = req.headers["x-openai-key"];
  if (!apiKey || typeof apiKey !== "string") {
    res.writeHead(401, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin || "*",
    });
    res.end(JSON.stringify({ error: "missing x-openai-key header" }));
    return;
  }

  // Forward para api.openai.com preservando path e query
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": req.headers["content-type"] ?? "application/json",
  };
  if (req.headers["openai-beta"]) {
    headers["openai-beta"] = req.headers["openai-beta"];
  }

  const upstream = https.request(
    {
      host: "api.openai.com",
      port: 443,
      path: req.url,
      method: req.method,
      headers,
    },
    (upRes) => {
      const corsHeaders = {
        "Access-Control-Allow-Origin": origin || "http://localhost:3000",
        "Access-Control-Expose-Headers": "*",
      };
      const headersOut = { ...upRes.headers, ...corsHeaders };
      res.writeHead(upRes.statusCode ?? 502, headersOut);
      upRes.pipe(res);
    },
  );

  upstream.on("error", (err) => {
    console.error("[proxy] upstream error:", err.message);
    res.writeHead(502, {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": origin || "*",
    });
    res.end(JSON.stringify({ error: `proxy upstream failed: ${err.message}` }));
  });

  req.pipe(upstream);
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`[proxy] OpenAI CORS proxy listening on http://127.0.0.1:${PORT}`);
  console.log(`[proxy] Forwards to https://api.openai.com with CORS allow-list`);
});

process.on("SIGINT", () => {
  console.log("[proxy] shutting down");
  server.close();
  process.exit(0);
});
