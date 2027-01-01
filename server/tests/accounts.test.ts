import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { addressOf } from '../src/accounts';
import { mailFrom } from '../src/mail';
import { settingsFrom } from '../src/settings';
import { cleanUp, start } from './start';

cleanUp();

function open(more: Parameters<typeof start>[0] = {}) {
  const server = start({ withMail: true, ...more });
  const call = (method: string, path: string, body?: object, { token = '', code = 'mei-1' } = {}) =>
    Promise.resolve(server.app.request(path, { method, body: body && JSON.stringify(body), headers: { ...(code && { Authorization: `Bearer ${code}` }), ...(token && { 'X-Account': token }) } }));
  const signIn = async (email = 'mei@example.com') => {
    expect((await call('POST', '/account/code', { email })).status).toBe(204);
    return (await call('POST', '/account/sign-in', { email, code: server.mails.at(-1)!.code })).json() as Promise<{ token: string; data: string | null; version: number }>;
  };
  const later = (minutes: number) => (server.clock.now = new Date(server.clock.now.getTime() + minutes * 60_000));
  return { ...server, call, signIn, later };
}
const problem = async (response: Response) => ((await response.json()) as { problem: string }).problem;

describe('accounts', () => {
  test('F1 the right numbers make an account, whatever the capitals', async () => {
    const { signIn, mails } = open();
    expect(await signIn(' Mei@Example.com ')).toMatchObject({ data: null, version: 0 });
    expect(mails).toEqual([{ to: 'mei@example.com', code: expect.stringMatching(/^\d{6}$/) }]);
  });

  test('F2 an email with an account brings back what it kept', async () => {
    const { call, signIn } = open();
    const first = await signIn();
    expect(await (await call('PUT', '/account', { data: '{"a":1}', version: 0 }, { token: first.token })).json()).toEqual({ data: '{"a":1}', version: 1 });
    const second = await signIn('MEI@example.com');
    expect(second).toMatchObject({ data: '{"a":1}', version: 1 });
    expect(second.token).not.toBe(first.token);
    expect((await signIn('ben@example.com')).data).toBeNull();
  });

  /** Mei has asked for a code. `attempt` types one, and `wrong` types another than the right one. */
  const asked = async () => {
    const server = open();
    const email = 'mei@example.com';
    const attempt = (code: string) => server.call('POST', '/account/sign-in', { email, code });
    const ask = () => server.call('POST', '/account/code', { email });
    const right = () => server.mails.at(-1)!.code;
    expect(await problem(await attempt('123456'))).toBe('old');
    await ask();
    return { ...server, attempt, ask, right, wrong: () => attempt(right() === '000000' ? '000001' : '000000') };
  };

  test('F3 wrong numbers can be tried again', async () => {
    const { attempt, right, wrong } = await asked();
    for (let i = 0; i < 4; i++) expect(await problem(await wrong())).toBe('wrong');
    expect((await attempt(right())).status).toBe(200);
  });

  test('F4 after 10 minutes a code is too old', async () => {
    const { attempt, ask, right, later } = await asked();
    later(9);
    expect((await attempt(right())).status).toBe(200);
    await ask();
    later(10);
    expect(await problem(await attempt(right()))).toBe('old');
  });

  test('F5 after 5 wrong tries only a new code works', async () => {
    const { attempt, ask, right, wrong } = await asked();
    for (let i = 0; i < 4; i++) await wrong();
    expect(await problem(await wrong())).toBe('too-many');
    expect(await problem(await attempt(right()))).toBe('too-many');
    await ask();
    expect((await attempt(right())).status).toBe(200);
  });

  test('F6 a code works once', async () => {
    const { attempt, right } = await asked();
    expect((await attempt(right())).status).toBe(200);
    expect(await problem(await attempt(right()))).toBe('old');
  });

  test('F7 no more than 5 codes an hour for an address, 10 for an invite', async () => {
    const { call, later } = open();
    const ask = async (email: string, code = 'mei-1') => (await call('POST', '/account/code', { email }, { code })).status;
    for (let i = 0; i < 5; i++) expect(await ask('mei@example.com')).toBe(204);
    expect(await ask('mei@example.com')).toBe(429);
    expect(await ask('mei@example.com', 'ben-2')).toBe(429);
    for (let i = 0; i < 5; i++) expect(await ask(`${i}@example.com`)).toBe(204);
    expect(await ask('other@example.com')).toBe(429);
    expect(await ask('other@example.com', 'ben-2')).toBe(204);
    later(61);
    expect(await ask('mei@example.com')).toBe(204);
  });

  test('F8 two phones never undo each other', async () => {
    const { call, signIn } = open();
    const [a, b] = [(await signIn()).token, (await signIn()).token];
    expect((await call('PUT', '/account', { data: 'one', version: 0 }, { token: a })).status).toBe(200);
    const late = await call('PUT', '/account', { data: 'two', version: 0 }, { token: b });
    expect(late.status).toBe(409);
    expect(await late.json()).toEqual({ data: 'one', version: 1 });
    expect((await call('PUT', '/account', { data: 'two', version: 1 }, { token: b })).status).toBe(200);
    expect(await (await call('GET', '/account', undefined, { token: a })).json()).toEqual({ data: 'two', version: 2 });
  });

  const files = (folder: string) => readdirSync(folder).filter(name => name.startsWith('accounts.db')).map(name => readFileSync(join(folder, name), 'latin1')).join('');

  test('F9 signing out is for one phone, also without an invite', async () => {
    const { call, signIn, folder } = open();
    const [a, b] = [(await signIn()).token, (await signIn()).token];
    expect((await call('DELETE', '/account/phone', undefined, { token: b, code: '' })).status).toBe(204);
    expect(await problem(await call('GET', '/account', undefined, { token: b }))).toBe('signed-out');
    expect((await call('GET', '/account', undefined, { token: a })).status).toBe(200);
    expect(files(folder)).toContain('mei@example.com');
    expect(files(folder)).not.toContain(a);
  });

  test('F10 deleting leaves nothing, for every phone, also without an invite', async () => {
    const { call, signIn, folder, log } = open();
    const [a, b] = [(await signIn()).token, (await signIn()).token];
    await call('PUT', '/account', { data: 'MY-RECEIPTS', version: 0 }, { token: a });
    expect(files(folder)).toContain('MY-RECEIPTS');
    expect((await call('DELETE', '/account', undefined, { token: a, code: '' })).status).toBe(204);
    expect(await problem(await call('PUT', '/account', { data: 'x', version: 1 }, { token: b }))).toBe('signed-out');
    expect(files(folder)).not.toMatch(/mei@example\.com|MY-RECEIPTS/);
    expect((await signIn()).data).toBeNull();
    expect(log.join()).not.toMatch(/example|\d{6}/);
  });

  test('needs an invite, an address and a sensible size', async () => {
    const { call, mails, signIn } = open();
    for (const code of ['', 'nobody']) expect((await call('POST', '/account/code', { email: 'mei@example.com' }, { code })).status).toBe(401);
    for (const email of ['', 'mei', 'a@b', 'a@b.co, c@d.co', 'a@b.co\nBcc: c@d.co', '<a@b.co>', 7]) expect((await call('POST', '/account/code', { email })).status).toBe(400);
    expect(mails).toEqual([]);
    expect(addressOf(`${'a'.repeat(250)}@b.co`)).toBeNull();
    const { token } = await signIn();
    expect((await call('PUT', '/account', { data: 'x'.repeat(4 * 1024 * 1024), version: 0 }, { token })).status).toBe(400);
    expect((await call('GET', '/account', undefined, { token, code: 'nobody' })).status).toBe(401);
  });

  test('without a mailbox there are no accounts, and a mailbox that fails says so', async () => {
    const without = start();
    expect(await (await without.app.request('/health')).json()).toEqual({ ok: true });
    expect((await without.app.request('/account', { headers: { Authorization: 'Bearer mei-1' } })).status).toBe(404);
    const { app, call, log } = open({ mail: async to => { throw Object.assign(new Error(`no ${to}`), { code: 'EAUTH' }); } });
    expect(await (await app.request('/health')).json()).toEqual({ ok: true, accounts: true });
    expect((await call('POST', '/account/code', { email: 'mei@example.com' })).status).toBe(502);
    expect(log.at(-1)).toBe('A code could not be sent: EAUTH');
  });

  test('a browser may use all of it from the app, and from nowhere else', async () => {
    const { app } = open();
    const ask = (origin: string) => app.request('/account', { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'x-account' } });
    const allowed = await ask('https://jxboi.github.io');
    expect(allowed.headers.get('Access-Control-Allow-Methods')).toContain('PUT');
    expect(allowed.headers.get('Access-Control-Allow-Headers')).toContain('X-Account');
    expect((await ask('https://example.com')).status).toBe(403);
  });

  test('the settings of the mailbox belong together', () => {
    const env = { OPENROUTER_API_KEY: 'k' };
    expect(settingsFrom(env).mail).toBeNull();
    expect(settingsFrom({ ...env, MAIL_USER: 'me@gmail.com', MAIL_PASSWORD: 'abcd efgh ijkl mnop' }).mail).toEqual({ host: 'smtp.gmail.com', port: 465, user: 'me@gmail.com', password: 'abcdefghijklmnop' });
    expect(() => settingsFrom({ ...env, MAIL_USER: 'me@gmail.com' })).toThrow('belong together');
  });

  test('a mailbox that does not answer safely gets no password', async () => {
    const heard: string[] = [];
    // A plain one, without TLS
    const box = Bun.listen({ hostname: '127.0.0.1', port: 0, socket: {
      open: s => void s.write('220 stand-in\r\n'),
      data: (s, bytes) => {
        heard.push(bytes.toString());
        s.write(bytes.toString().startsWith('EHLO') ? '250 stand-in\r\n' : '500 no\r\n');
      },
    } });
    await expect(mailFrom({ host: '127.0.0.1', port: box.port, user: 'me@example.com', password: 'PASSWORD' })('mei@example.com', '123456')).rejects.toThrow();
    box.stop(true);
    expect(heard.join()).toContain('EHLO');
    expect(heard.join()).not.toMatch(/AUTH|PASSWORD/);
  });
});
