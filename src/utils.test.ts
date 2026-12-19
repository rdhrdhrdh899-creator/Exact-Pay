import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateUpiUrl,
  generateShareablePayUrl,
  isFirestoreOfflineError,
} from './utils';

test('generateUpiUrl builds a valid NPCI UPI URI with formatted amount', () => {
  const uri = generateUpiUrl('upi', {
    upiId: 'vibe@okaxis',
    payeeName: 'Studio Drop',
    amount: '499',
    note: 'Merch Drop',
  });

  assert.equal(
    uri,
    'upi://pay?pa=vibe@okaxis&pn=Studio%20Drop&am=499.00&tn=Merch%20Drop&cu=INR'
  );
});

test('generateUpiUrl translates bank account and IFSC into NPCI VPA format', () => {
  const uri = generateUpiUrl('bank', {
    upiId: '',
    payeeName: 'Aarav',
    amount: '150.5',
    note: '',
    accountNo: '987654321012',
    ifsc: 'sbin0001234',
  });

  assert.equal(
    uri,
    'upi://pay?pa=987654321012@SBIN0001234.ifsc.npci&pn=Aarav&am=150.50&cu=INR'
  );
});

test('generateShareablePayUrl encodes pay parameters and non-default theme', () => {
  const url = generateShareablePayUrl(
    'upi',
    {
      upiId: 'hello@upi',
      payeeName: 'Dinesh',
      amount: '99',
      note: 'Coffee',
    },
    'midnight-royal'
  );

  assert.match(url, /\/pay\?/);
  assert.match(url, /pa=hello%40upi/);
  assert.match(url, /am=99\.00/);
  assert.match(url, /t=midnight-royal/);
});

test('isFirestoreOfflineError detects offline/unavailable errors without masking permissions', () => {
  assert.equal(
    isFirestoreOfflineError(new Error('Failed to get document because the client is offline.')),
    true
  );
  assert.equal(
    isFirestoreOfflineError({ code: 'unavailable', message: 'Backend unreachable' }),
    true
  );
  assert.equal(
    isFirestoreOfflineError({
      code: 'permission-denied',
      message: 'Missing or insufficient permissions.',
    }),
    false
  );
  assert.equal(
    isFirestoreOfflineError(new Error('Missing or insufficient permissions.')),
    false
  );
});
