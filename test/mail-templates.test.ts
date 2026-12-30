import { test } from 'node:test';
import assert from 'node:assert/strict';
import { customerConfirmation, staffNotice } from '@/lib/mail-templates';
import type { NotifiableRequest } from '@/lib/types-mail';

const SITE = 'https://banesta-store.vercel.app';

const request: NotifiableRequest = {
  id: 42,
  reference: 'BNS-2026-00011',
  customerName: 'Петар Петровски',
  customerPhone: '070123456',
  customerEmail: 'petar@example.com',
  note: null,
  total: 1234.5,
  createdAt: '30.12.2026 14:05',
  items: [
    { productName: 'ПЕ ОГРЛИЦА Ф 25Х3/4"', unit: 'ком', unitPrice: 133.15, quantity: 6 },
    { productName: 'ПРСКАЛКА HUNTER PGP', unit: 'ком', unitPrice: 436.8, quantity: 1 }
  ]
};

test('the customer is told what they asked for, with the reference to quote back', () => {
  const mail = customerConfirmation(request, SITE);
  assert.match(mail.subject, /BNS-2026-00011/);
  for (const item of request.items) assert.ok(mail.text.includes(item.productName));
  assert.match(mail.text, /1.?234[.,]50/);
  assert.match(mail.text, /Петар Петровски/);
});

test('the customer is told it is not an order and nothing was charged', () => {
  // The shop takes no payment and nothing is reserved until staff answer. Saying so in the one
  // message a customer is certain to read is what stops them expecting goods to be put aside.
  const mail = customerConfirmation(request, SITE);
  assert.match(mail.text, /не е нарачка/);
  assert.match(mail.text, /не е наплатено/);
  assert.match(mail.text, /продавница/);
});

test('staff get the phone number, which is how they actually answer', () => {
  const mail = staffNotice(request, SITE);
  assert.match(mail.subject, /Петар Петровски/);
  assert.match(mail.text, /070123456/);
});

test('the link to the request is absolute, and a link rather than a button', () => {
  // A relative path in an email resolves against the mail client, not the shop, so it goes nowhere.
  const mail = staffNotice(request, SITE);
  assert.ok(mail.text.includes(`${SITE}/admin/baranja/42`));
  assert.ok(mail.html.includes(`href="${SITE}/admin/baranja/42"`));
  assert.match(mail.html, /види го барањето/);
  assert.ok(!/padding:10px|border-radius:6px/.test(mail.html));
});

test('a trailing slash on the configured address does not double up', () => {
  const mail = staffNotice(request, 'https://banesta-store.vercel.app/');
  assert.ok(mail.html.includes('href="https://banesta-store.vercel.app/admin/baranja/42"'));
});

test('a note is carried when there is one and left out when there is not', () => {
  assert.ok(!customerConfirmation(request, SITE).text.includes('Забелешка'));
  const withNote = { ...request, note: 'Ќе дојдам во сабота' };
  assert.match(customerConfirmation(withNote, SITE).text, /Забелешка: Ќе дојдам во сабота/);
  assert.match(staffNotice(withNote, SITE).text, /Забелешка: Ќе дојдам во сабота/);
});

test('an address the shop does not have is simply not printed', () => {
  const anonymous = { ...request, customerEmail: null };
  assert.ok(!staffNotice(anonymous, SITE).text.includes('Е-пошта'));
});

test('a product name with a quote in it cannot break the markup', () => {
  // Their ERP is full of names like 'ПЕ ОГРЛИЦА Ф 25Х3/4"', so this is the ordinary case here
  // rather than a hostile one, and an unescaped quote would end an attribute mid-table.
  const mail = customerConfirmation(request, SITE);
  assert.ok(mail.html.includes('25Х3/4&quot;'));
  assert.ok(!mail.html.includes('25Х3/4"'));
});

test('the markup escapes anything a customer typed into the note', () => {
  const nasty = { ...request, note: '<script>alert(1)</script>' };
  const mail = staffNotice(nasty, SITE);
  assert.ok(!mail.html.includes('<script>'));
  assert.ok(mail.html.includes('&lt;script&gt;'));
});

test('the customer gets a way back to their own request', () => {
  // Accounts exist so a customer can follow what the shop answers. A confirmation with no link
  // leaves them to remember the address, which is most of the reason they would not come back.
  const mail = customerConfirmation(request, SITE);
  assert.ok(mail.text.includes(`${SITE}/moi-baranja/42`));
  assert.ok(mail.html.includes(`href="${SITE}/moi-baranja/42"`));
  assert.match(mail.html, /следете го барањето/);
});

test('the customer is never pointed at the admin panel', () => {
  const mail = customerConfirmation(request, SITE);
  assert.ok(!mail.text.includes('/admin'));
  assert.ok(!mail.html.includes('/admin'));
});
