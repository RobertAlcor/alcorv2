const fs = require('node:fs');
const assert = require('node:assert/strict');
const { stripTypeScriptTypes } = require('node:module');

const root = process.argv[2] || 'src/app/api/admin/bookings';
function load(path, bindings, entry) {
  const source = fs.readFileSync(path, 'utf8')
    .replace(/^import[\s\S]*?from '[^']+'\n/gm, '')
    .replaceAll('export ', '');
  return Function(...Object.keys(bindings), stripTypeScriptTypes(source) + '\nreturn ' + entry)(...Object.values(bindings));
}

const field = new Proxy(() => {}, { get: () => () => field });
const z = {
  string: () => field, number: () => field, enum: () => field,
  literal: () => field, boolean: () => field,
  object: () => ({ safeParse: (data) => ({ success: true, data }) }),
};
const site = { url: 'https://example.invalid', domain: 'example.invalid', brand: 'Fixture',
  founder: { name: 'Owner' }, contact: { email: 'owner@example.invalid' } };
const id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const booking = { id, status: 'pending', name: 'Fixture', email: 'mock@example.invalid',
  ref_number: 'MOCK', channel: 'phone', topic: 'Webdesign',
  slot_start: '2026-12-10T10:00:00Z', slot_end: '2026-12-10T10:30:00Z' };

function fixture(route, options = {}) {
  const events = [], errors = [];
  let row = { ...booking, status: options.status ?? booking.status };
  const chain = {
    from: () => chain, eq: () => chain, select: () => chain,
    lt: () => chain, gt: () => chain, not: () => chain,
    limit: async () => ({ data: [], error: null }),
    single: async () => ({ data: row, error: null }),
    update(fields) {
      events.push('update:'+fields.status);
      if (!options.dbError) row = { ...row, ...fields };
      return { eq: async () => ({ error: options.dbError ? { code: 'MOCK' } : null }) };
    },
    insert(fields) {
      events.push('insert:'+fields.status);
      row = { ...fields, id };
      return chain;
    },
  };
  const console = { error: (...args) => errors.push(args) };
  const attempt = load('src/lib/booking-notifications.ts', { console }, 'attemptBookingNotification');
  const send = async () => {
    events.push('send');
    if (options.transportError) throw Error('private data');
    return options.result ?? { data: { id: 'mock-message' }, error: null };
  };
  const POST = load(root + '/' + route + '/route.ts', {
    NextResponse: { json: (body, opts) => ({ body, status: opts?.status ?? 200 }) },
    z, isAdminLoggedIn: async () => !options.unauthorized,
    supabaseAdmin: chain, SITE: site, generateIcs: () => 'MOCK ICS',
    sendBookingConfirmedToCustomer: send, sendBookingDeclinedToCustomer: send,
    BOOKING_CONFIG: { durationMinutes: 30 }, generateRefNumber: () => 'MOCK',
    attemptBookingNotification: attempt, console,
  }, 'POST');
  const call = () => POST({
    json: async () => ({ ...booking, slotStart: booking.slot_start, reason: 'fixture',
      sendCustomerMail: options.sendCustomerMail ?? true }),
  }, { params: Promise.resolve({ id }) });
  return { call, events, errors };
}

(async () => {
  const routes = [ ['[id]/approve', 'update:confirmed'], ['[id]/decline','update:declined'],
    ['create', 'insert:confirmed'] ];
  const cases = [
    ['resolved rejection', { result: { data: null, error: { message: 'private data' } } }, 'unconfirmed'],
    ['transport error', { transportError: true }, 'unconfirmed'],
    ['missing provider ID', { result: { data: { id: '' }, error: null } }, 'unconfirmed'],
    ['accepted', {}, 'accepted'],
  ];
  for (const [route, persisted] of routes) {
    for (const [name, options, expected] of cases) {
      const t = fixture(route, options);
      const result = await t.call();
      assert.equal(result.status, 200);
      assert.equal(result.body.ok, true);
      assert.equal(result.body.notification, expected, route + ': ' + name);
      assert.deepEqual(t.events, [persisted, 'send']);
      assert.equal(t.errors.length, expected === 'unconfirmed' ? 1 : 0);
      assert.doesNotMatch(JSON.stringify([result, t.errors]), /private data/);
      console.log('PASS', route, name);
    }
    const blocked = fixture(route, { unauthorized: true });
    assert.equal((await blocked.call()).status, 401);
    assert.deepEqual(blocked.events, []);
  }
  for (const [route, persisted] of routes.slice(0, 2)) {
    const t = fixture(route);
    await t.call();
    const repeated = await t.call();
    assert.equal(repeated.body.alreadyConfirmed ?? repeated.body.alreadyDone, true);
    assert.equal(repeated.body.notification, undefined);
    assert.deepEqual(t.events, [persisted, 'send']);
    const failed = fixture(route, { dbError: true });
    assert.equal((await failed.call()).status, 500);
    assert.deepEqual(failed.events, [persisted]);
  }
  const manual = fixture('create', { sendCustomerMail: false });
  assert.equal((await manual.call()).body.notification, 'not_requested');
  assert.deepEqual(manual.events, ['insert:confirmed']);
  console.log('20 isolated admin checks passed. No database or email contacted.');
})().catch((error) => { console.error(error); process.exitCode = 1; });
