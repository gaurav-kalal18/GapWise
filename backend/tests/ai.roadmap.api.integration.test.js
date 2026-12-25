
"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const {
  getDatabase,
  closeDatabase,
} = require("../src/db/connection");

const { migrateDatabase } = require("../src/db/migrate");

const {
  registerUser,
  loginUser,
} = require("../src/services/auth.service");

const {
  MAX_INPUT_BYTES,
} = require("../src/services/ai.roadmap.service");

test(
  "AI roadmap API enforces authentication, origin, consent and request limits",
  { timeout: 30000 },
  async () => {
    const directory = fs.mkdtempSync(
      path.join(os.tmpdir(), "gapwise-ai-api-")
    );

    const previousPath = process.env.GAPWISE_DB_PATH;
    const previousEnabled = process.env.AI_ROADMAP_ENABLED;

    let server = null;

    try {
      process.env.GAPWISE_DB_PATH = path.join(
        directory,
        "test.db"
      );

      process.env.AI_ROADMAP_ENABLED = "true";

      const db = getDatabase();
      migrateDatabase(db);

      async function createAccount(label) {
        const email = `${label}@example.test`;
        const password = "SyntheticSecure#2026";

        await registerUser({
          name: "Synthetic Tester",
          email,
          password,
        });

        const session = await loginUser({
          email,
          password,
        });

        return `gapwise_session=${session.token}`;
      }

      const noConsentCookie = await createAccount("no-consent");
      const oversizedCookie = await createAccount("oversized");
      const disabledCookie = await createAccount("disabled");

      const app = require("../src/app");

      server = app.listen(0, "127.0.0.1");

      await new Promise((resolve, reject) => {
        if (server.listening) return resolve();

        server.once("listening", resolve);
        server.once("error", reject);
      });

      const url =
        `http://127.0.0.1:${server.address().port}/api/ai/roadmap`;

      const baseHeaders = {
        "Content-Type": "application/json",
        "X-GapWise-Request": "1",
        Origin: "http://localhost:5173",
      };

      const validBody = {
        candidateProfile: {
          skills: [],
          projects: "",
        },
        jobProfile: {
          title: "Software Engineer",
        },
        aiDataConsent: true,
      };

      // 1. Guests cannot access AI personalization.
      const guestResponse = await fetch(url, {
        method: "POST",
        headers: baseHeaders,
        body: JSON.stringify(validBody),
      });

      assert.equal(guestResponse.status, 401);

      // 2. Untrusted browser origins are rejected.
      const badOriginResponse = await fetch(url, {
        method: "POST",
        headers: {
          ...baseHeaders,
          Origin: "https://untrusted.example",
          Cookie: noConsentCookie,
        },
        body: JSON.stringify(validBody),
      });

      assert.equal(badOriginResponse.status, 403);

      // 3. Missing mutation-verification header is rejected.
      const missingMarkerResponse = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: "http://localhost:5173",
          Cookie: noConsentCookie,
        },
        body: JSON.stringify(validBody),
      });

      assert.equal(missingMarkerResponse.status, 403);

      // 4. Missing explicit AI consent is rejected.
      const noConsentResponse = await fetch(url, {
        method: "POST",
        headers: {
          ...baseHeaders,
          Cookie: noConsentCookie,
        },
        body: JSON.stringify({
          ...validBody,
          aiDataConsent: false,
        }),
      });

      assert.equal(noConsentResponse.status, 400);

      // 5. Oversized AI requests are rejected.
      const oversizedResponse = await fetch(url, {
        method: "POST",
        headers: {
          ...baseHeaders,
          Cookie: oversizedCookie,
        },
        body: JSON.stringify({
          ...validBody,
          padding: "x".repeat(MAX_INPUT_BYTES + 100),
        }),
      });

      assert.equal(oversizedResponse.status, 413);

      // 6. Disabled AI returns a safe service-unavailable response.
      process.env.AI_ROADMAP_ENABLED = "false";

      const disabledResponse = await fetch(url, {
        method: "POST",
        headers: {
          ...baseHeaders,
          Cookie: disabledCookie,
        },
        body: JSON.stringify(validBody),
      });

      assert.equal(disabledResponse.status, 503);

      const disabledBody = await disabledResponse.json();

      assert.match(
        disabledBody.message,
        /AI personalization is disabled/
      );

      assert.equal(
        disabledResponse.headers.get("cache-control"),
        "no-store"
      );

      console.log("PASS: Guest access rejected.");
      console.log("PASS: Untrusted origin rejected.");
      console.log("PASS: Missing mutation header rejected.");
      console.log("PASS: Missing AI consent rejected.");
      console.log("PASS: Oversized AI request rejected.");
      console.log("PASS: Disabled AI handled safely.");
      console.log("SUCCESS: AI route security checks passed.");

    } finally {
      if (server) {
        await new Promise((resolve) => {
          server.close(() => resolve());
        });
      }

      closeDatabase();

      if (previousPath === undefined) {
        delete process.env.GAPWISE_DB_PATH;
      } else {
        process.env.GAPWISE_DB_PATH = previousPath;
      }

      if (previousEnabled === undefined) {
        delete process.env.AI_ROADMAP_ENABLED;
      } else {
        process.env.AI_ROADMAP_ENABLED = previousEnabled;
      }

      fs.rmSync(directory, {
        recursive: true,
        force: true,
      });
    }
  }
);
