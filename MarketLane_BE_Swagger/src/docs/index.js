import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const specification = JSON.parse(readFileSync(new URL("./openapi.json", import.meta.url), "utf8"));
const version = "5.17.14";
const cdn = "https://cdn.jsdelivr.net/npm/swagger-ui-dist@" + version;
const files = ["swagger-ui.css", "swagger-ui-bundle.js"];
function findLocalAssets() {
  try { return dirname(require.resolve("swagger-ui-dist/swagger-ui-bundle.js")); }
  catch { return undefined; }
}
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const json = value => escapeHtml(JSON.stringify(value, null, 2));
const resolve = schema => {
  if (!schema?.$ref) return schema;
  return schema.$ref.split("/").slice(1).reduce((node, key) => node?.[key], specification);
};

// An offline-readable reference remains available even when CDN assets are blocked.
function referencePage() {
  const sections = Object.entries(specification.paths).flatMap(([path, operations]) =>
    Object.entries(operations).map(([method, operation]) => {
      const parameters = (operation.parameters || []).map(resolve);
      const requests = Object.entries(operation.requestBody?.content || {}).map(([mime, content]) =>
        `<h4>Request · ${escapeHtml(mime)}</h4>${Object.entries(content.examples || {}).map(([name, data]) => `<p>${escapeHtml(name)}</p><pre>${json(data.value)}</pre>`).join("") || `<pre>${json(resolve(content.schema))}</pre>`}`
      ).join("");
      const responses = Object.entries(operation.responses).map(([status, response]) =>
        `<details><summary>${escapeHtml(status)} — ${escapeHtml(response.description)}</summary>${Object.values(response.content || {}).flatMap(content => Object.entries(content.examples || {}).map(([name, data]) => `<p>${escapeHtml(name)}</p><pre>${json(data.value)}</pre>`)).join("")}</details>`
      ).join("");
      return `<section><h2><span>${escapeHtml(method.toUpperCase())}</span> ${escapeHtml(path)}</h2><p><strong>${escapeHtml(operation.summary)}</strong></p><p>${escapeHtml(operation.description)}</p><p>Authorization: ${operation.security.length ? "Bearer JWT" : "Public"}</p>${parameters.length ? `<h4>Parameters</h4><ul>${parameters.map(p => `<li>${escapeHtml(p.name)} (${escapeHtml(p.in)}): ${escapeHtml(p.description || "")}</li>`).join("")}</ul>` : ""}${requests}<h4>Responses</h4>${responses}</section>`;
    })
  ).join("");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MarketLane API Reference</title><style>body{font:15px/1.6 system-ui,sans-serif;margin:0;background:#f3f5fb;color:#18223b}main{max-width:1000px;margin:auto;padding:28px}section{background:white;border:1px solid #dce2f0;border-radius:12px;padding:18px;margin:16px 0}h2{font-size:17px;overflow-wrap:anywhere}h2 span{background:#dce3ff;color:#292677;border-radius:6px;padding:6px 9px}pre{background:#101b30;color:#e1e9ff;padding:16px;overflow:auto;border-radius:8px;font-size:13px}summary{cursor:pointer}a{color:#3837aa}</style><main><h1>MarketLane API reference</h1><p>Offline-readable OpenAPI examples. Example IDs, tokens and OTPs must be replaced with actual values.</p><p><a href="/api-docs">Interactive Swagger UI</a> · <a href="/openapi.json">Download OpenAPI JSON</a></p>${sections}</main></html>`;
}
export function mountDocumentation(app, env = process.env) {
  // Disabled in production unless explicitly enabled.
  if (env.ENABLE_SWAGGER === "false" || (env.NODE_ENV === "production" && env.ENABLE_SWAGGER !== "true")) return;
  const localAssets = findLocalAssets();
  const source = localAssets ? "/api-docs/assets" : cdn;
  for (const file of files) {
    if (localAssets) app.get("/api-docs/assets/" + file, (_req, res) => res.sendFile(join(localAssets, file)));
  }
  app.get(["/openapi.json", "/api-docs/openapi.json"], (_req, res) => res.json(specification));
  app.get("/api-docs/reference", (_req, res) => res.type("html").send(referencePage()));
  app.get(["/api-docs", "/api-docs/"], (_req, res) => {
    res.type("html").send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MarketLane Swagger UI</title><link rel="stylesheet" href="${source}/swagger-ui.css">
<style>body{margin:0;font-family:system-ui,sans-serif}.doc-nav{padding:14px 24px;background:#eef0ff;color:#25225f;display:flex;flex-wrap:wrap;gap:16px;align-items:center}.doc-nav a{color:#29268f}.doc-note{padding:12px 24px;color:#475569}</style>
</head><body><nav class="doc-nav"><strong>MarketLane API</strong><a href="/openapi.json">OpenAPI JSON</a><a href="/api-docs/reference">Offline reference</a></nav>
<p class="doc-note">${localAssets ? "Swagger UI assets are served locally." : "Swagger UI loads pinned CDN assets; use the offline reference if your network blocks the CDN. For local testing with JWTs, install local assets (see README)."} Use test credentials only.</p>
<div id="swagger-ui"><p class="doc-note">Loading Swagger UI… If it does not load, open the offline reference above.</p></div>
<script src="${source}/swagger-ui-bundle.js"></script><script>
if (typeof SwaggerUIBundle === "function") {
  SwaggerUIBundle({
    url: "/openapi.json", dom_id: "#swagger-ui",
    deepLinking: true, displayRequestDuration: true, docExpansion: "list",
    filter: true, persistAuthorization: false, validatorUrl: null
  });
} else {
  document.getElementById("swagger-ui").textContent = "Swagger UI assets could not be loaded. Open the offline reference or import the JSON into Postman.";
}
</script></body></html>`);
  });
}
