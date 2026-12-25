
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  prepareContext,
  validateOutput,
  personalizeRoadmap,
  assertRequest,
  callGemini,
} = require('../src/services/ai.roadmap.service');

const profile = {
  skills: [],
  projects: [
    'Demo Project',
    'Python Node.js',
    'Built an application in Python.',
    'Implemented a backend service using Node.js.',
  ].join('\n'),
};

const job = { title: 'Backend engineer' };

const analysis = {
  roadmap: [
    {
      skill: 'Software testing',
      priority: 'high',
      evidenceStatus: 'partial',
      actions: ['Write tests for errors.'],
    },
    {
      skill: 'Security fundamentals',
      priority: 'medium',
      evidenceStatus: 'not_demonstrated',
      actions: ['Implement access controls.'],
    },
  ],
};

const consentedRequest = {
  aiDataConsent: true,
  candidateProfile: profile,
  jobProfile: job,
};

const answer = (context) => ({
  recommendations: context.gaps.map((gap) => ({
    skill: gap.skill,
    steps: [
      'Write a small working feature.',
      'Test the new behavior and edge cases.',
    ],
    deliverable: 'A working example and documented test results.',
    projectId: gap.project?.id || null,
  })),
});

test('requires explicit real-user AI consent', () => {
  assert.throws(
    () =>
      assertRequest({
        candidateProfile: profile,
        jobProfile: job,
      }),
    /explicit consent/i
  );

  assert.throws(
    () =>
      assertRequest({
        ...consentedRequest,
        aiDataConsent: false,
      }),
    /explicit consent/i
  );

  assert.doesNotThrow(() => assertRequest(consentedRequest));
});

test('rejects oversized request', () => {
  assert.throws(
    () =>
      assertRequest({
        aiDataConsent: true,
        candidateProfile: {
          projects: 'x'.repeat(30000),
        },
        jobProfile: job,
      }),
    /input limit/i
  );
});

test('server analysis overrides spoofed browser gaps and scores', async () => {
  let seen;

  const out = await personalizeRoadmap(
    {
      ...consentedRequest,
      readiness: { score: 100 },
      roadmap: [{ skill: 'Wrong' }],
    },
    {
      analyze: () => analysis,
      generate: async (context) => {
        seen = context;
        return answer(context);
      },
    }
  );

  assert.deepEqual(
    out.recommendations.map((item) => item.skill),
    ['Software testing', 'Security fundamentals']
  );

  assert.equal(seen.gaps[0].priority, 'high');
  assert.equal(out.recommendations[0].evidenceStatus, 'partial');
  assert.equal(
    out.recommendations[1].evidenceStatus,
    'not_demonstrated'
  );

  assert.equal(
    out.dataPolicy,
    'user-consented-minimized-evidence'
  );
});

test('redacts email addresses and URLs from selected project evidence', () => {
  const candidate = {
    skills: [],
    projects: [
      'Demo Project',
      'Java Python',
      'Built an application.',
      'Contact dev@example.com and visit https://example.com/projects.',
    ].join('\n'),
  };

  const context = prepareContext(candidate, job, analysis);
  const serialized = JSON.stringify(context);

  assert.doesNotMatch(serialized, /dev@example\.com/i);
  assert.doesNotMatch(serialized, /https:\/\/example\.com/i);
  assert.equal(context.gaps.length, 2);
});

test('redacts phone-like numbers from project evidence', () => {
  const candidate = {
    skills: [],
    projects: [
      'Demo Project',
      'Node.js',
      'Implemented a backend service.',
      'Contact number: +91 98765 43210',
    ].join('\n'),
  };

  const context = prepareContext(candidate, job, analysis);

  assert.doesNotMatch(
    JSON.stringify(context),
    /\+91 98765 43210/
  );
});

test('does not forward unrelated projects as evidence', () => {
  const candidate = {
    skills: [],
    projects: [
      'Photography Portfolio',
      'Camera Lightroom',
      'Edited photographs for a portfolio.',
    ].join('\n'),
  };

  const context = prepareContext(candidate, job, analysis);

  for (const gap of context.gaps) {
    assert.equal(gap.project, null);
  }
});

test('rejects changed skills, incomplete entries and invented gaps', () => {
  const context = prepareContext(profile, job, analysis);

  assert.throws(
    () =>
      validateOutput(
        {
          recommendations: [
            {
              skill: 'Unrelated',
              steps: [
                'A very useful implementation step.',
                'A second detailed implementation step.',
              ],
              deliverable: 'Document tested behavior.',
            },
          ],
        },
        context.gaps
      )
  );

  assert.throws(
    () =>
      validateOutput(
        {
          recommendations: [
            {
              ...answer(context).recommendations[0],
              skill: context.gaps[0].skill,
            },
          ],
        },
        context.gaps
      )
  );
});

test('rejects invented project attribution', () => {
  const context = prepareContext(profile, job, analysis);

  assert.throws(
    () =>
      validateOutput(
        {
          recommendations: context.gaps.map((gap) => ({
            ...answer({ gaps: [gap] }).recommendations[0],
            projectId: 'invented-project',
          })),
        },
        context.gaps
      ),
    /project attribution/i
  );
});

test('provider request is JSON-structured and keeps API key in header', async () => {
  const context = prepareContext(profile, job, analysis);
  let args;

  const out = await callGemini(context, {
    apiKey: 'test-secret',
    fetchImpl: async (url, options) => {
      args = { url, options };

      return {
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [
                  { text: JSON.stringify(answer(context)) },
                ],
              },
            },
          ],
        }),
      };
    },
  });

  assert.equal(out.recommendations.length, 2);
  assert.equal(
    args.options.headers['x-goog-api-key'],
    'test-secret'
  );
  assert.equal(args.options.body.includes('test-secret'), false);
  assert.equal(
    JSON.parse(args.options.body).generationConfig.responseMimeType,
    'application/json'
  );
});

test('provider quota failure leaves deterministic assessment untouched', async () => {
  const original = JSON.stringify(analysis);

  await assert.rejects(
    personalizeRoadmap(consentedRequest, {
      analyze: () => analysis,
      generate: async () => {
        throw Object.assign(
          new Error('Gemini free-tier limit reached.'),
          { status: 503 }
        );
      },
    }),
    /Gemini free-tier limit reached/i
  );

  assert.equal(JSON.stringify(analysis), original);
});

test('provider failure is handled without leaking internal errors', async () => {
  await assert.rejects(
    personalizeRoadmap(consentedRequest, {
      analyze: () => analysis,
      generate: async () => {
        throw new Error('Internal provider response details');
      },
    }),
    (error) => {
      assert.equal(error.status, 503);
      assert.match(error.message, /AI personalization unavailable/i);
      assert.doesNotMatch(error.message, /Internal provider/i);
      return true;
    }
  );
});
