export const GITHUB_URL = 'https://github.com/kin-xu1-k7/Fluxion';

export const MEDIA_URLS = {
  heroLoopVideo:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261204_052837_d9e45929-36e7-4080-b7ae-1d6e0b3612fc.mp4',
  heroPoster:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_052643_7d69d62b-d00e-4d3d-b505-11c8a6880ff8.png&w=1920&q=85',
  diveVideo:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261204_052900_326755b7-0208-470f-a280-cf6feb400b92.mp4',
  returnVideo:
    'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/84e0f229-61cf-4457-a722-5f6e53f55f9d.mp4',
  pcModelGlb:
    'https://cdn.jsdelivr.net/gh/MahumSamar/crt-dive-studio-model@v1/pc.glb',
};

export const STAGE_PANELS = [
  {
    index: 0,
    num: '01',
    word: 'WINDOW',
    copy: 'Sliding Window tracks request timestamps in a rolling interval and prunes expired entries before admitting traffic.',
    meta: 'POST /api/v1/ratelimit/check · algorithm: "sliding-window"',
  },
  {
    index: 1,
    num: '02',
    word: 'REDIS',
    copy: 'Shared state runs inside single Redis Lua scripts using URL-safe Base64 key encoding so decisions execute atomically.',
    meta: 'RATE_LIMITER_STORAGE=redis · ZSET + Hash Lua scripts',
  },
  {
    index: 2,
    num: '03',
    word: 'BUCKET',
    copy: 'Token Bucket grants controlled bursts up to capacity and refills continuously at tokens per second. Zero refill persists depleted state.',
    meta: 'POST /api/v1/ratelimit/check · algorithm: "token-bucket"',
  },
  {
    index: 3,
    num: '04',
    word: 'ATOMIC',
    copy: 'Rate-limit checks execute as indivisible operations, preventing concurrent requests from bypassing configured limits.',
    meta: 'Verified with 25 JUnit tests & 10-worker Memurai runs',
  },
];

export const OVERVIEW_CAPABILITIES = [
  {
    index: '01',
    title: 'Distributed Rate Limiting',
    description:
      'Enforces per-client, per-endpoint request budgets using in-memory or shared Redis-compatible storage.',
    detail: 'clientId + endpoint key isolation',
  },
  {
    index: '02',
    title: 'Redis-Backed State',
    description:
      'Executes Sliding Window and Token Bucket operations atomically through Redis Lua scripts using Spring Data Redis.',
    detail: 'URL-safe Base64 key encoding',
  },
  {
    index: '03',
    title: 'Sliding Window Strategy',
    description:
      'Tracks request timestamps within a rolling interval and removes expired entries before evaluating incoming requests.',
    detail: 'Parameters: limit, windowMs',
  },
  {
    index: '04',
    title: 'Token Bucket Strategy',
    description:
      'Allows controlled bursts up to capacity and replenishes tokens at a configurable rate.',
    detail: 'Parameters: capacity, refillRate',
  },
  {
    index: '05',
    title: 'Concurrent Request Handling',
    description:
      'Uses per-key atomic operations in memory and atomic Redis scripts to handle concurrent requests safely.',
    detail: '10 workers · 1,000 requests verified',
  },
  {
    index: '06',
    title: 'REST API Semantics',
    description:
      'Validates incoming requests, returns structured error responses and provides rate-limit information through HTTP headers.',
    detail: 'GET /api/v1/health · POST /api/v1/ratelimit/check',
  },
];
