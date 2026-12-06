const test = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const app = require("../server");

test("API Integration & Security Middleware Suite (Supertest)", async (t) => {
  await t.test("GET /health returns 200 and security headers from Helmet", async () => {
    const res = await request(app).get("/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.status, "ok");
    assert.ok(res.headers["x-content-type-options"], "Helmet should set x-content-type-options");
  });

  await t.test("CORS blocks unauthorized origin", async () => {
    const res = await request(app)
      .get("/health")
      .set("Origin", "https://malicious-site.example.com");
    assert.equal(res.status, 500);
  });

  await t.test("CORS allows authorized localhost and Vercel production origin", async () => {
    const res = await request(app)
      .get("/health")
      .set("Origin", "https://job-board-two-blush.vercel.app");
    assert.equal(res.status, 200);
    assert.equal(res.headers["access-control-allow-origin"], "https://job-board-two-blush.vercel.app");
  });

  await t.test("POST /api/resume/evaluate returns 400 when resume is missing", async () => {
    const res = await request(app)
      .post("/api/resume/evaluate")
      .send({});
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  await t.test("POST /api/resume/evaluate returns 200 with deterministic score & security headers", async () => {
    const res = await request(app)
      .post("/api/resume/evaluate")
      .send({
        resume: `
          Jane Doe
          jane@example.com | 555-123-4567 | linkedin.com/in/janedoe

          WORK EXPERIENCE
          Software Engineer | Acme | 2022 - Present
          • Built REST APIs with Node.js and Express, reducing latency by 30%.

          TECHNICAL SKILLS
          Node.js, Express, MongoDB, React, TypeScript
        `
      });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(typeof res.body.data.overallScore === "number");
    assert.ok(res.headers["ratelimit-limit"], "RateLimit headers should be present on /api/resume");
  });

  await t.test("Protected endpoints (/api/applications/me, /api/resume/my-evaluations) reject unauthenticated requests with 401", async () => {
    const [appRes, evalRes] = await Promise.all([
      request(app).get("/api/applications/me"),
      request(app).get("/api/resume/my-evaluations")
    ]);
    assert.equal(appRes.status, 401);
    assert.equal(evalRes.status, 401);
  });

  await t.test("GET /api-docs.json returns OpenAPI 3.0 specification", async () => {
    const res = await request(app).get("/api-docs.json");
    assert.equal(res.status, 200);
    assert.equal(res.body.openapi, "3.0.3");
    assert.ok(res.body.paths["/api/resume/evaluate"]);
  });

  await t.test("POST /api/jobs rejects unauthenticated job creation with 401", async () => {
    const res = await request(app)
      .post("/api/jobs")
      .send({ title: "Test Job" });
    assert.equal(res.status, 401);
  });
});
