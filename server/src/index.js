require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const compression = require('compression');
const morgan = require('morgan');
const { connectDB } = require('./config/db');
const { applySecurity, csrfErrorHandler } = require('./middleware/security');
const api = require('./routes/api');
const admin = require('./routes/admin');
const { ensureAdmin } = require('./lib/store');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '64kb' }));
app.use(cookieParser());
app.use(compression());

applySecurity(app);

app.use('/api', api);
app.use('/api/admin', admin);

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));
app.use(csrfErrorHandler);
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong.' : err.message || 'Error' });
});

connectDB(process.env.MONGO_URI).finally(async () => {
  const user = process.env.ADMIN_USER || 'admin';
  const pass = process.env.ADMIN_PASS || 'abuja-hunt-admin';
  if (!process.env.ADMIN_PASS) {
    console.warn('[admin] Using default admin password — set ADMIN_PASS in .env!');
  }
  await ensureAdmin(user, pass, process.env.ADMIN_EMAIL || '');
  console.log(`[admin] Admin user ready (${user})`);
  app.listen(PORT, () => console.log(`[server] Abuja Hunt API on http://localhost:${PORT}`));
});
