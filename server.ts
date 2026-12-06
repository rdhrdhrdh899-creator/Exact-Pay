import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Canonical server-side pricing for Exact Pay Pro (never trust client-sent price for Pro)
const PRO_PRICE_INR = 49;
const MIN_SUPPORT_INR = 10;
const MAX_SUPPORT_INR = 50000;

// In-memory HMAC signing secret for Pro unlock tokens (falls back to cryptographically random key)
const PRO_TOKEN_SECRET =
  process.env.PRO_TOKEN_SECRET || crypto.randomBytes(32).toString('hex');

type PaymentPurpose = 'pro' | 'support';

interface OrderRecord {
  txnid: string;
  purpose: PaymentPurpose;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  phone: string;
  status: 'pending' | 'success' | 'failure' | 'tampered';
  verified: boolean;
  mihpayid?: string;
  mode?: string;
  bankRefNum?: string;
  errorMessage?: string;
  proToken?: string;
  createdAt: number;
  completedAt?: number;
}

// In-memory store for orders created in this server lifecycle (auto-pruned after 24h)
const orders = new Map<string, OrderRecord>();

function pruneExpiredOrders() {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  for (const [id, record] of orders.entries()) {
    if (record.createdAt < cutoff) {
      orders.delete(id);
    }
  }
}

function getPayUConfig() {
  const key = (process.env.PAYU_MERCHANT_KEY || '').trim();
  const salt = (process.env.PAYU_MERCHANT_SALT || '').trim();
  const envRaw = (process.env.PAYU_ENV || 'test').trim().toLowerCase();
  const mode: 'test' | 'live' = envRaw === 'live' || envRaw === 'production' ? 'live' : 'test';
  const actionUrl =
    mode === 'live'
      ? 'https://secure.payu.in/_payment'
      : 'https://test.payu.in/_payment';

  return {
    key,
    salt,
    mode,
    actionUrl,
    configured: Boolean(key && salt),
  };
}

// Strip pipe delimiter and control chars so PayU hash string fields cannot be injected
function sanitizePayUField(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[|\r\n\t<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

// Official PayU India SHA-512 forward hash:
// sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
function generatePayUHash(params: {
  key: string;
  salt: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  udf1: string;
}): string {
  const hashSequence = [
    params.key,
    params.txnid,
    params.amount,
    params.productinfo,
    params.firstname,
    params.email,
    params.udf1,
    '', // udf2
    '', // udf3
    '', // udf4
    '', // udf5
    '', // udf6
    '', // udf7
    '', // udf8
    '', // udf9
    '', // udf10
    params.salt,
  ].join('|');

  return crypto.createHash('sha512').update(hashSequence).digest('hex');
}

// Official PayU India SHA-512 reverse hash verification for callback responses:
// sha512([additionalCharges|]SALT|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
function verifyPayUResponseHash(
  body: Record<string, unknown>,
  key: string,
  salt: string
): boolean {
  const receivedHash = typeof body.hash === 'string' ? body.hash.trim().toLowerCase() : '';
  if (!/^[a-f0-9]{128}$/.test(receivedHash)) {
    return false;
  }

  const str = (v: unknown) => (typeof v === 'string' ? v : '');
  const baseFields = [
    salt,
    str(body.status),
    '', // udf10
    '', // udf9
    '', // udf8
    '', // udf7
    '', // udf6
    str(body.udf5),
    str(body.udf4),
    str(body.udf3),
    str(body.udf2),
    str(body.udf1),
    str(body.email),
    str(body.firstname),
    str(body.productinfo),
    str(body.amount),
    str(body.txnid),
    key,
  ];

  const additionalCharges = str(body.additionalCharges).trim();
  const hashSequence = additionalCharges
    ? `${additionalCharges}|${baseFields.join('|')}`
    : baseFields.join('|');

  const expectedHash = crypto.createHash('sha512').update(hashSequence).digest('hex');

  const expectedBuf = Buffer.from(expectedHash, 'hex');
  const receivedBuf = Buffer.from(receivedHash, 'hex');
  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

// Create HMAC-SHA256 signed Pro unlock token verified server-side
function signProToken(txnid: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      txnid,
      tier: 'pro',
      iat: Date.now(),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', PRO_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyProToken(token: string): { txnid: string; tier: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, receivedSig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', PRO_TOKEN_SECRET)
    .update(payload)
    .digest('base64url');

  const a = Buffer.from(expectedSig);
  const b = Buffer.from(receivedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (parsed && parsed.tier === 'pro' && typeof parsed.txnid === 'string') {
      return { txnid: parsed.txnid, tier: parsed.tier };
    }
  } catch {
    return null;
  }
  return null;
}

// Derive safe callback origin strictly from configured APP_URL or trusted proxy headers
function getTrustedOrigin(req: Request): string {
  const configuredAppUrl = (process.env.APP_URL || '').trim();
  if (configuredAppUrl) {
    try {
      const parsed = new URL(configuredAppUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // fall through to request host
    }
  }

  const forwardedHost = req.get('x-forwarded-host');
  const rawHost = (forwardedHost ? forwardedHost.split(',')[0].trim() : req.get('host')) || `localhost:${PORT}`;
  const forwardedProto = req.get('x-forwarded-proto');
  const proto =
    forwardedProto === 'https' || forwardedProto === 'http'
      ? forwardedProto
      : rawHost.startsWith('localhost') || rawHost.startsWith('127.0.0.1')
      ? 'http'
      : 'https';

  try {
    const parsed = new URL(`${proto}://${rawHost}`);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // fallback below
  }

  return `http://localhost:${PORT}`;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '50kb' }));
  app.use(express.urlencoded({ extended: false, limit: '50kb' }));

  // 1. Public PayU configuration status (no secrets exposed)
  app.get('/api/payu/config', (_req: Request, res: Response) => {
    const cfg = getPayUConfig();
    res.json({
      configured: cfg.configured,
      mode: cfg.mode,
      proPriceInr: PRO_PRICE_INR,
      minSupportInr: MIN_SUPPORT_INR,
      maxSupportInr: MAX_SUPPORT_INR,
    });
  });

  // 2. Initiate a PayU Hosted Checkout payment (generates server-side SHA-512 hash)
  app.post('/api/payu/initiate', (req: Request, res: Response) => {
    pruneExpiredOrders();

    const cfg = getPayUConfig();
    if (!cfg.configured) {
      res.status(503).json({
        code: 'PAYU_NOT_CONFIGURED',
        error:
          'PayU Merchant Key and Salt are not configured on the server yet. Add PAYU_MERCHANT_KEY and PAYU_MERCHANT_SALT in your environment secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const purpose: PaymentPurpose | null =
      body.purpose === 'pro' ? 'pro' : body.purpose === 'support' ? 'support' : null;

    if (!purpose) {
      res.status(400).json({ error: 'Invalid payment purpose.' });
      return;
    }

    const firstname = sanitizePayUField(body.firstname, 60);
    const email = sanitizePayUField(body.email, 100).toLowerCase();
    const phoneDigits = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '') : '';

    if (firstname.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }

    let amountNum = PRO_PRICE_INR;
    let productinfo = 'Exact Pay Pro Unlock';

    if (purpose === 'support') {
      const parsedAmount = Number(body.amount);
      if (
        !Number.isFinite(parsedAmount) ||
        parsedAmount < MIN_SUPPORT_INR ||
        parsedAmount > MAX_SUPPORT_INR
      ) {
        res.status(400).json({
          error: `Support amount must be between ₹${MIN_SUPPORT_INR} and ₹${MAX_SUPPORT_INR.toLocaleString('en-IN')}.`,
        });
        return;
      }
      amountNum = Math.round(parsedAmount * 100) / 100;
      productinfo = 'Support Exact Pay';
    }

    const amount = amountNum.toFixed(2);
    const txnid = `EP${Date.now().toString(36).toUpperCase()}${crypto
      .randomBytes(6)
      .toString('hex')
      .toUpperCase()}`;

    const origin = getTrustedOrigin(req);
    const callbackUrl = `${origin}/api/payu/callback`;

    const hash = generatePayUHash({
      key: cfg.key,
      salt: cfg.salt,
      txnid,
      amount,
      productinfo,
      firstname,
      email,
      udf1: purpose,
    });

    orders.set(txnid, {
      txnid,
      purpose,
      amount,
      productinfo,
      firstname,
      email,
      phone: phoneDigits,
      status: 'pending',
      verified: false,
      createdAt: Date.now(),
    });

    res.json({
      actionUrl: cfg.actionUrl,
      mode: cfg.mode,
      fields: {
        key: cfg.key,
        txnid,
        amount,
        productinfo,
        firstname,
        email,
        phone: phoneDigits,
        surl: callbackUrl,
        furl: callbackUrl,
        udf1: purpose,
        udf2: '',
        udf3: '',
        udf4: '',
        udf5: '',
        hash,
      },
    });
  });

  // 3. PayU POST callback endpoint (surl & furl) with strict reverse SHA-512 verification
  app.post('/api/payu/callback', (req: Request, res: Response) => {
    const cfg = getPayUConfig();
    const body = (req.body || {}) as Record<string, unknown>;
    const txnid = typeof body.txnid === 'string' ? body.txnid.trim() : '';

    if (!txnid || !/^[A-Za-z0-9_-]{6,40}$/.test(txnid)) {
      res.redirect(303, '/?payu_status=invalid');
      return;
    }

    const order = orders.get(txnid);
    if (!order || !cfg.configured) {
      res.redirect(303, `/?payu_status=unknown&payu_txnid=${encodeURIComponent(txnid)}`);
      return;
    }

    // Prevent replay/downgrade of an already verified successful order
    if (order.verified && order.status === 'success') {
      res.redirect(303, `/?payu_status=success&payu_txnid=${encodeURIComponent(txnid)}`);
      return;
    }

    const rawStatus = typeof body.status === 'string' ? body.status.trim().toLowerCase() : 'failure';
    const hashValid = verifyPayUResponseHash(body, cfg.key, cfg.salt);
    const responseAmount = Number(body.amount);
    const expectedAmount = Number(order.amount);
    const amountMatches =
      Number.isFinite(responseAmount) && Math.abs(responseAmount - expectedAmount) < 0.005;
    const purposeMatches = body.udf1 === order.purpose;

    order.mihpayid = sanitizePayUField(body.mihpayid, 60) || undefined;
    order.mode = sanitizePayUField(body.mode, 30) || undefined;
    order.bankRefNum = sanitizePayUField(body.bank_ref_num, 60) || undefined;
    order.errorMessage = sanitizePayUField(body.error_Message || body.field9, 160) || undefined;
    order.completedAt = Date.now();

    if (hashValid && amountMatches && purposeMatches && rawStatus === 'success') {
      order.status = 'success';
      order.verified = true;
      if (order.purpose === 'pro') {
        order.proToken = signProToken(order.txnid);
      }
      res.redirect(303, `/?payu_status=success&payu_txnid=${encodeURIComponent(txnid)}`);
      return;
    }

    if (!hashValid || !amountMatches || !purposeMatches) {
      order.status = 'tampered';
      order.verified = false;
      order.errorMessage = 'Payment verification signature mismatch.';
      res.redirect(303, `/?payu_status=failed&payu_txnid=${encodeURIComponent(txnid)}`);
      return;
    }

    order.status = 'failure';
    order.verified = false;
    res.redirect(303, `/?payu_status=failed&payu_txnid=${encodeURIComponent(txnid)}`);
  });

  // 4. Query verified transaction receipt & Pro token after PayU redirect
  app.get('/api/payu/status/:txnid', (req: Request, res: Response) => {
    const txnid = (req.params.txnid || '').trim();
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(txnid)) {
      res.status(400).json({ error: 'Invalid transaction ID.' });
      return;
    }

    const order = orders.get(txnid);
    if (!order) {
      res.status(404).json({ error: 'Transaction record not found or expired.' });
      return;
    }

    res.json({
      txnid: order.txnid,
      purpose: order.purpose,
      amount: order.amount,
      productinfo: order.productinfo,
      firstname: order.firstname,
      status: order.status,
      verified: order.verified,
      mihpayid: order.mihpayid,
      mode: order.mode,
      bankRefNum: order.bankRefNum,
      errorMessage: order.errorMessage,
      completedAt: order.completedAt,
      proToken: order.verified && order.purpose === 'pro' ? order.proToken : undefined,
    });
  });

  // 5. Verify a Pro unlock Bearer token
  app.get('/api/pro/verify', (req: Request, res: Response) => {
    const authHeader = req.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ isPro: false });
      return;
    }

    const verified = verifyProToken(token);
    if (!verified) {
      res.status(401).json({ isPro: false });
      return;
    }

    res.json({ isPro: true, txnid: verified.txnid });
  });

  // Mount Vite dev server in development or static dist in production
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Exact Pay server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
