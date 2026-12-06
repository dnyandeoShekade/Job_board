module.exports = {
  openapi: "3.0.3",
  info: {
    title: "JobSphere AI Job Portal & Career Intelligence API",
    version: "1.0.0",
    description:
      "REST API for JobSphere: JWT Role-Based Auth, Job Listings, AI-Scored Applications, Deterministic Resume Analyzer, and Gemini Skill Gap Intelligence.",
  },
  servers: [
    { url: "http://localhost:5000", description: "Local Development Server" },
  ],
  paths: {
    "/health": {
      get: {
        summary: "Health & Database Status",
        responses: { 200: { description: "Server and MongoDB connection status" } },
      },
    },
    "/api/auth/register": {
      post: { summary: "Register a candidate or recruiter account", responses: { 201: { description: "Created" } } },
    },
    "/api/auth/login": {
      post: { summary: "Authenticate and receive JWT bearer token", responses: { 200: { description: "OK" } } },
    },
    "/api/jobs": {
      get: { summary: "List & filter job postings", responses: { 200: { description: "OK" } } },
      post: { summary: "Create a job posting (authenticated)", responses: { 201: { description: "Created" }, 401: { description: "Unauthorized" } } },
    },
    "/api/applications/submit": {
      post: {
        summary: "Submit job application with PDF resume & automatic AI Job Match scoring",
        responses: { 201: { description: "Application created with aiMatchScore" }, 401: { description: "Unauthorized" } },
      },
    },
    "/api/applications": {
      get: {
        summary: "List applications (supports ?sort=aiMatch for recruiter ranking)",
        responses: { 200: { description: "OK" }, 401: { description: "Unauthorized" } },
      },
    },
    "/api/resume/evaluate": {
      post: {
        summary: "Evaluate raw resume text or structured JSON against STAR/CAR/XYZ/10-Pillar ATS",
        responses: { 200: { description: "Deterministic 100-point evaluation payload" }, 400: { description: "Missing resume" } },
      },
    },
    "/api/resume/evaluate-file": {
      post: {
        summary: "Upload a PDF resume for automated parsing and deterministic evaluation",
        responses: { 200: { description: "Evaluation payload" }, 422: { description: "Unreadable PDF" } },
      },
    },
    "/api/resume/skill-gap": {
      post: {
        summary: "Analyze candidate skill gaps and generate Gemini + Zod career roadmaps",
        responses: { 200: { description: "Skill gap intelligence payload" } },
      },
    },
  },
};
