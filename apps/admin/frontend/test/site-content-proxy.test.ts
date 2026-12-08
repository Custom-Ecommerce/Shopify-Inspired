import { test, before, afterEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";

const realFetch = globalThis.fetch;

type Handler = (request: NextRequest, context?: { params: Promise<{ key: string }> }) => Promise<Response>;
let list: { GET: Handler };
let one: { GET: Handler; PUT: Handler };
let publish: { POST: Handler };
let unpublish: { POST: Handler };
let restore: { POST: Handler };
let preview: { POST: Handler };
let media: { POST: Handler };

before(async () => {
  process.env.ADMIN_BACKEND_API_URL = "http://admin.test";
  list = (await import("../app/api/site-content/route")) as never;
  one = (await import("../app/api/site-content/[key]/route")) as never;
  publish = (await import("../app/api/site-content/[key]/publish/route")) as never;
  unpublish = (await import("../app/api/site-content/[key]/unpublish/route")) as never;
  restore = (await import("../app/api/site-content/[key]/restore/route")) as never;
  preview = (await import("../app/api/site-content/[key]/preview/route")) as never;
  media = (await import("../app/api/site-content/media/route")) as never;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

type Call = { url: string; init: RequestInit | undefined };

function stubBackend(status: number, payload: unknown): Call[] {
  const calls: Call[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init });
    return new Response(JSON.stringify(payload), { status, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  return calls;
}

const ctx = (key: string) => ({ params: Promise.resolve({ key }) });

function req(method: string, path: string, body?: unknown, cookie = "markaz-admin-session=tok", headers: Record<string, string> = {}): NextRequest {
  return new NextRequest("http://admin.local" + path, {
    method,
    headers: { ...(cookie ? { cookie } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}

test("the list is forwarded with the session as a bearer token and no query", async () => {
  const calls = stubBackend(200, { sections: [], groups: [] });
  const response = await list.GET(req("GET", "/api/site-content?x=1"));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(calls[0]!.url, "http://admin.test/api/admin/site-content");
  assert.equal((calls[0]!.init?.headers as Record<string, string>).authorization, "Bearer tok");
});

test("no session means 401 and nothing is sent to the backend", async () => {
  const calls = stubBackend(200, {});
  const response = await one.GET(req("GET", "/api/site-content/hero", undefined, ""), ctx("hero"));
  assert.equal(response.status, 401);
  assert.equal(calls.length, 0);
});

test("a section that does not exist is a 404 here and never reaches the backend", async () => {
  const calls = stubBackend(200, {});
  for (const handler of [() => one.GET(req("GET", "/api/site-content/nope"), ctx("nope")), () => one.PUT(req("PUT", "/api/site-content/nope", { revision: 0, content: {} }), ctx("nope")), () => publish.POST(req("POST", "/api/site-content/nope/publish", { revision: 0 }), ctx("nope")), () => preview.POST(req("POST", "/api/site-content/nope/preview", {}), ctx("nope"))]) {
    assert.equal((await handler()).status, 404);
  }
  assert.equal(calls.length, 0);
});

test("saving forwards { revision, content } to the section's own address", async () => {
  const calls = stubBackend(200, { key: "faq" });
  const response = await one.PUT(req("PUT", "/api/site-content/faq", { revision: 3, content: { title: { en: "Hi", ur: "" } } }), ctx("faq"));
  assert.equal(response.status, 200);
  assert.equal(calls[0]!.url, "http://admin.test/api/admin/site-content/faq");
  assert.equal(calls[0]!.init?.method, "PUT");
  assert.deepEqual(JSON.parse(String(calls[0]!.init?.body)), { revision: 3, content: { title: { en: "Hi", ur: "" } } });
});

test("a save, publish or restore with a body of the wrong shape is a 422 with the field, and nothing is sent", async () => {
  const calls = stubBackend(200, {});
  const save = await one.PUT(req("PUT", "/api/site-content/faq", { revision: "x", content: {} }), ctx("faq"));
  assert.equal(save.status, 422);
  assert.equal(((await save.json()) as { issues: Array<{ path: string }> }).issues[0]!.path, "revision");
  assert.equal((await publish.POST(req("POST", "/api/site-content/faq/publish", { revision: -1 }), ctx("faq"))).status, 422);
  assert.equal((await restore.POST(req("POST", "/api/site-content/faq/restore", { revision: 1 }), ctx("faq"))).status, 422);
  assert.equal((await publish.POST(req("POST", "/api/site-content/faq/publish", { revision: 1, extra: true }), ctx("faq"))).status, 422);
  assert.equal((await one.PUT(req("PUT", "/api/site-content/faq", "not json"), ctx("faq"))).status, 400);
  assert.equal(calls.length, 0);
});

test("publish, unpublish, restore and preview go to their own backend addresses", async () => {
  const calls = stubBackend(200, { key: "hero" });
  await publish.POST(req("POST", "/api/site-content/hero/publish", { revision: 4 }), ctx("hero"));
  await unpublish.POST(req("POST", "/api/site-content/hero/unpublish", { revision: 5 }), ctx("hero"));
  await restore.POST(req("POST", "/api/site-content/hero/restore", { revision: 6, version: 2 }), ctx("hero"));
  await preview.POST(req("POST", "/api/site-content/hero/preview", {}), ctx("hero"));
  assert.deepEqual(
    calls.map((call) => call.init?.method + " " + call.url.replace("http://admin.test", "")),
    ["POST /api/admin/site-content/hero/publish", "POST /api/admin/site-content/hero/unpublish", "POST /api/admin/site-content/hero/restore", "POST /api/admin/site-content/hero/preview"],
  );
});

test("a blocked publish comes back as a 422 with every field problem", async () => {
  stubBackend(422, { error: "This section cannot be published yet.", code: "PUBLISH_BLOCKED", issues: [{ path: "items.0.answer.en", message: "Required before publishing." }] });
  const response = await publish.POST(req("POST", "/api/site-content/faq/publish", { revision: 2 }), ctx("faq"));
  assert.equal(response.status, 422);
  assert.deepEqual(((await response.json()) as { issues: unknown[] }).issues, [{ path: "items.0.answer.en", message: "Required before publishing." }]);
});

test("a revision clash is a 409, and an audit failure keeps its message", async () => {
  stubBackend(409, { error: "This section was changed by someone else. Reload it and try again." });
  assert.equal((await one.PUT(req("PUT", "/api/site-content/faq", { revision: 1, content: {} }), ctx("faq"))).status, 409);
  stubBackend(500, { error: "The change could not be recorded and was not applied" });
  const response = await publish.POST(req("POST", "/api/site-content/faq/publish", { revision: 1 }), ctx("faq"));
  assert.equal(response.status, 500);
  assert.match(((await response.json()) as { error: string }).error, /could not be recorded/);
});

test("a write from another site is refused", async () => {
  const calls = stubBackend(200, {});
  const response = await one.PUT(req("PUT", "/api/site-content/faq", { revision: 1, content: {} }, "markaz-admin-session=tok", { origin: "http://evil.example", host: "admin.local" }), ctx("faq"));
  assert.equal(response.status, 403);
  assert.equal(calls.length, 0);
});

test("a picture goes to the backend as a form, the browser's boundary kept, and the answer comes back", async () => {
  const calls = stubBackend(200, { url: "https://res.cloudinary.com/x/y.png", publicId: "markaz/site/y" });
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" }), "a.png");
  const request = new NextRequest("http://admin.local/api/site-content/media", { method: "POST", headers: { cookie: "markaz-admin-session=tok" }, body: form });
  const response = await media.POST(request);
  assert.equal(response.status, 200);
  assert.equal(calls[0]!.url, "http://admin.test/api/admin/site-content/media");
  const headers = calls[0]!.init?.headers as Record<string, string>;
  assert.equal(headers.authorization, "Bearer tok");
  assert.equal(headers["content-type"], undefined, "no content type of ours: the form sets its own boundary");
  assert.ok(calls[0]!.init?.body instanceof FormData);
});

test("an upload the backend refuses keeps its status: too large, wrong kind, image store down", async () => {
  for (const status of [413, 415, 503, 400]) {
    stubBackend(status, { error: "No." });
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array([1])], { type: "image/png" }), "a.png");
    const response = await media.POST(new NextRequest("http://admin.local/api/site-content/media", { method: "POST", headers: { cookie: "markaz-admin-session=tok" }, body: form }));
    assert.equal(response.status, status);
  }
  stubBackend(502, { error: "The picture was refused by the image store" });
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array([1])], { type: "image/png" }), "a.png");
  assert.equal((await media.POST(new NextRequest("http://admin.local/api/site-content/media", { method: "POST", headers: { cookie: "markaz-admin-session=tok" }, body: form }))).status, 502);
});
