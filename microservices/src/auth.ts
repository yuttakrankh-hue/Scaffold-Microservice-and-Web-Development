import { Elysia } from 'elysia';

type DemoUser = {
  id: string;
  role: 'buyer' | 'admin';
};

const demoSessions = new Map<string, DemoUser>([
  ['week7-test-buyer', { id: 'buyer-01', role: 'buyer' }],
  ['week7-test-admin', { id: 'admin-01', role: 'admin' }]
]);

export const authDemoRoutes = new Elysia({ name: 'week7-auth-demo' })
  .derive(({ cookie: { demo_session } }) => {
    const sessionId = demo_session?.value;
    const currentUser =
      typeof sessionId === 'string'
        ? demoSessions.get(sessionId) ?? null
        : null;

    return { currentUser };
  })
  .get('/api/v1/week7/demo/product', ({ currentUser, status }) => {
    if (!currentUser) {
      return status(401, { error: { code: 'UNAUTHENTICATED' } });
    }

    return {
      data: [
        {"id":"notebok","name":"Book"},
        {"id":"Pencil","name":"Pen"},
      ]
    };
  })
  .get('/api/v1/week7/demo/admin/audit', ({ currentUser, status }) => {
    if (!currentUser) {
      return status(401, { error: { code: 'UNAUTHENTICATED' } });
    }

    if (currentUser.role !== 'admin') {
      return status(403, { error: { code: 'FORBIDDEN' } });
    }

    return { data: { allowed: true } };
  });


  