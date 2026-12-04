import { createRequire } from 'module';
const require = createRequire(import.meta.url);

/**
 * DEVELOPMENT ONLY. Serves POST /mock-api by executing the real backend (.gs files)
 * in the simulator from ../tests/gas-mock.js. "Google" tokens are faked here as
 * `demo:<email>` so screens can be tried locally. Never used in production builds.
 */
export function mockApiPlugin() {
  const { createContext } = require('../../tests/gas-mock.js');
  const ctx = createContext({
    tokens: (t) => {
      if (!t.startsWith('demo:')) return null;
      const email = t.slice(5).toLowerCase();
      return { aud: 'mock-client', iss: 'https://accounts.google.com', exp: String(Math.floor(Date.now() / 1000) + 3600),
        email_verified: 'true', sub: 'sub-' + email, email, name: email.split('@')[0].replace(/\./g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) };
    }
  });
  ctx.initializeDatabase();
  ctx.__props.GOOGLE_CLIENT_ID = 'mock-client';
  ctx.__props.ADMIN_EMAILS = 'admin@yantrix.demo';
  return {
    name: 'yantrix-mock-api',
    configureServer(server) {
      server.middlewares.use('/mock-api', (req, res) => {
        let body = '';
        req.on('data', (c) => { body += c; });
        req.on('end', () => {
          const out = ctx.doPost({ postData: { contents: body } });
          res.setHeader('Content-Type', 'application/json');
          setTimeout(() => res.end(out.getContent()), 120);
        });
      });
    }
  };
}
