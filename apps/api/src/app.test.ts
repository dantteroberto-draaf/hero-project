import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from './app.js';

describe('@hero/api health endpoint', () => {
  const appPromise = buildApp();

  afterAll(async () => {
    const app = await appPromise;
    await app.close();
  });

  it('returns 200 and shared game config on GET /health', async () => {
    const app = await appPromise;
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body).toMatchObject({
      status: 'ok',
      service: 'hero-api',
      devAuthMode: false,
      config: {
        maxEnergy: 100,
        maxCourage: 100,
        maxDailyEnergyRefills: 2,
        maxDailyCourageRefills: 2,
        orientation: 'landscape',
      },
    });
    expect(typeof body.timestamp).toBe('string');
    expect(typeof body.supabaseConfigured).toBe('boolean');
  });
});
