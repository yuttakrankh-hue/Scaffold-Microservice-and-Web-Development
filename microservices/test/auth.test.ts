import { expect, test } from 'bun:test';
import { authDemoRoutes } from '../src/auth';


function request(path: string, cookie?: string) {
  const headers: Record<string, string> = {};

  if (cookie) {
    headers.cookie = cookie;
  }

  return authDemoRoutes.handle(
    new Request('http://localhost' + path, { headers })
  );
}


test('rejects a request without a session', async () => {
  const response = await request('/api/v1/week7/demo/resources');
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({
    error: { code: 'UNAUTHENTICATED' }
  });
});

test('rejects an unknown session', async () => {
  const response = await request(
    '/api/v1/week7/demo/resources',
    'demo_session=unknown'
  );
  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({
    error: { code: 'UNAUTHENTICATED' }
  });
});

test('allows buyer resources but denies admin audit', async () => {
  const cookie = 'demo_session=week7-test-buyer';
  const resources = await request('/api/v1/week7/demo/resources', cookie);
  const audit = await request('/api/v1/week7/demo/admin/audit', cookie);
  expect(resources.status).toBe(200);
  expect(await resources.json()).toEqual({
    data: [
      {"id":"notebok","name":"Book"},
      {"id":"Pencil","name":"Pen"},
    ]
  });
  expect(audit.status).toBe(403);
  expect(await audit.json()).toEqual({
    error: { code: 'FORBIDDEN' }
  });
});

test('allows the seeded admin session to access admin audit', async () => {
  const response = await request(
    '/api/v1/week7/demo/admin/audit',
    'demo_session=week7-test-admin'
  );
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ data: { allowed: true } });
});


