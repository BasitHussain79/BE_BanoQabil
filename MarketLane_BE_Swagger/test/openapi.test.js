import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mountDocumentation } from "../src/docs/index.js";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const spec = JSON.parse(read("../src/docs/openapi.json"));
function deref(value) {
  if (!value?.$ref) return value;
  assert.ok(value.$ref.startsWith("#/"), "Expected local reference");
  const target = value.$ref.slice(2).split("/").reduce((node, key) => node?.[key], spec);
  assert.ok(target, "Unresolved reference " + value.$ref);
  return target;
}
function validateExample(value, schema, path) {
  schema = deref(schema);
  if (value === null && schema.nullable) return;
  if (schema.oneOf) {
    const matched = schema.oneOf.filter(s => { try { validateExample(value, s, path); return true; } catch { return false; } });
    assert.equal(matched.length, 1, path + " oneOf");
    return;
  }
  if (schema.enum) assert.ok(schema.enum.includes(value), path + " enum");
  if (schema.type === "object") {
    assert.ok(value && typeof value === "object" && !Array.isArray(value), path);
    for (const key of schema.required || []) assert.ok(Object.hasOwn(value, key), path + "." + key);
    for (const [key, child] of Object.entries(schema.properties || {}))
      if (Object.hasOwn(value, key)) validateExample(value[key], child, path + "." + key);
  } else if (schema.type === "array") {
    assert.ok(Array.isArray(value), path);
    for (const item of value) validateExample(item, schema.items, path + "[]");
  } else if (schema.type === "string") {
    assert.equal(typeof value, "string", path);
    if (schema.pattern) assert.match(value, new RegExp(schema.pattern), path);
    if (schema.minLength !== undefined) assert.ok(value.length >= schema.minLength, path);
    if (schema.maxLength !== undefined) assert.ok(value.length <= schema.maxLength, path);
  } else if (schema.type === "integer" || schema.type === "number") {
    assert.equal(typeof value, "number", path);
    if (schema.type === "integer") assert.ok(Number.isInteger(value), path);
    if (schema.minimum !== undefined) assert.ok(value >= schema.minimum, path);
    if (schema.maximum !== undefined) assert.ok(value <= schema.maximum, path);
  } else if (schema.type === "boolean") assert.equal(typeof value, "boolean", path);
}
test("OpenAPI operation coverage matches every existing REST route", () => {
  const found = new Set();
  const modules = [
    ["../src/app.js", ""],
    ["../src/routes/auth/index.js", "/api/auth"],
    ["../src/routes/user/index.js", "/api/users"],
    ["../src/routes/category/index.js", "/api/category"],
    ["../src/routes/ad/index.js", "/api/ads"],
    ["../src/routes/marketplace/index.js", "/api/market"],
  ];
  for (const [file, prefix] of modules) {
    const source = read(file);
    for (const match of source.matchAll(/\b(?:app|router|r)\.(get|post|put|patch|delete)\(\s*"([^"]+)"/g)) {
      const route = prefix + (prefix && match[2] === "/" ? "" : match[2]);
      found.add(match[1] + " " + route.replace(/:([a-zA-Z]+)/g, "{$1}"));
    }
  }
  // The ad router registers these methods dynamically in its action loop.
  for (const action of ["publish","sold","delete"]) found.add("post /api/ads/{id}/" + action);
  const documented = new Set(Object.entries(spec.paths).flatMap(([path, ops]) => Object.keys(ops).map(method => method + " " + path)));
  assert.deepEqual([...documented].sort(), [...found].sort());
  assert.equal(documented.size, 43);
});
test("OpenAPI references, unique operation IDs, examples and path parameters", () => {
  const ids = new Set();
  let examples = 0;
  function walk(node) {
    if (!node || typeof node !== "object") return;
    if (node.$ref) deref(node);
    for (const value of Object.values(node)) walk(value);
  }
  walk(spec);
  for (const [path, ops] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(ops)) {
      const label = method + " " + path;
      assert.ok(!ids.has(op.operationId), label); ids.add(op.operationId);
      assert.ok(op.summary && op.description && Array.isArray(op.security), label);
      assert.ok(Object.keys(op.responses).some(status => /^2/.test(status)), label);
      for (const key of path.matchAll(/\{([^}]+)\}/g))
        assert.ok((op.parameters || []).map(deref).some(p => p.in === "path" && p.name === key[1] && p.required), label);
      for (const content of [op.requestBody?.content, ...Object.values(op.responses).map(r => r.content)].filter(Boolean)) {
        for (const media of Object.values(content)) for (const example of Object.values(media.examples || {})) {
          validateExample(example.value, media.schema, label);
          examples++;
        }
      }
    }
  }
  assert.ok(examples > 100);
  assert.equal(spec.paths["/api/ads/{id}/images"].post.requestBody.content["multipart/form-data"].schema.$ref, "#/components/schemas/ImageUpload");
  assert.deepEqual(spec.paths["/api/auth/login"].post.security, []);
  assert.deepEqual(spec.paths["/api/users/me"].get.security, [{bearerAuth:[]}]);
  console.log("Validated example payloads:", examples);
});
test("documentation handlers serve UI, JSON and offline reference; production disabled by default", () => {
  const handlers = new Map();
  const app = { get: (routes, handler) => { for (const route of [routes].flat()) handlers.set(route, handler); } };
  mountDocumentation(app, {});
  assert.ok(handlers.has("/api-docs"));
  assert.ok(handlers.has("/api-docs/reference"));
  let body;
  const res = { type: () => res, send: value => { body = value; }, json: value => { body = value; } };
  handlers.get("/openapi.json")({}, res);
  assert.equal(body.info.title, "MarketLane Classifieds API");
  handlers.get("/api-docs")({}, res);
  assert.match(body, /SwaggerUIBundle/);
  assert.match(body, /persistAuthorization: false/);
  handlers.get("/api-docs/reference")({}, res);
  assert.match(body, /POST<\/span> \/api\/auth\/signup/);
  handlers.clear();
  mountDocumentation(app, {NODE_ENV:"production"});
  assert.equal(handlers.size,0);
  mountDocumentation(app, {ENABLE_SWAGGER:"false"});
  assert.equal(handlers.size,0);
});
