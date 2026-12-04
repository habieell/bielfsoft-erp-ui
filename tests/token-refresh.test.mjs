import assert from 'node:assert/strict';
import { test } from 'node:test';
import axios, { AxiosError } from 'axios';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

// Compile the actual TS module in memory; no browser, server, or emitted build files.
const filename = new URL('../src/utils/token-refresh.ts', import.meta.url);
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const exports = {};
vm.runInNewContext(compiled, { exports, require: createRequire(import.meta.url) });
const { installTokenRefresh } = exports;

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function response(config, data, status = 200) {
  return { config, data, status, statusText: String(status), headers: {} };
}

function unauthorized(config) {
  return new AxiosError(
    'Unauthorized',
    'ERR_BAD_REQUEST',
    config,
    undefined,
    response(config, { message: 'Unauthorized' }, 401)
  );
}

function fixture() {
  const gate = deferred();
  const refreshStarted = deferred();
  const waiting = deferred();
  const attempts = [];
  let refreshes = 0;
  let failure;
  const client = axios.create({ headers: { Authorization: 'Bearer expired-default' } });
  client.defaults.adapter = async (config) => {
    if (config.url === 'auth/refresh') {
      refreshes++;
      assert.equal(config.timeout, 10_000);
      refreshStarted.resolve();
      await gate.promise;
      if (failure === 'http') throw unauthorized(config);
      if (failure === 'network') throw new AxiosError('Network Error', 'ERR_NETWORK', config);
      if (failure === 'timeout') throw new AxiosError('Timed out', 'ECONNABORTED', config);
      return response(
        config,
        failure === 'malformed' ? { data: {} } : { data: { access_token: 'fresh-token' } }
      );
    }
    attempts.push({
      url: config.url,
      header: config.headers.get('Authorization'),
      retry: config._retry,
    });
    if (!config._retry || config.url === 'always-401' || config.url?.includes('auth/login')) {
      if (attempts.filter((x) => !x.retry).length === 3) waiting.resolve();
      throw unauthorized(config);
    }
    return response(config, { ok: true });
  };
  installTokenRefresh(client, 'auth/refresh', 'auth/login');
  return {
    client,
    gate,
    refreshStarted,
    waiting,
    attempts,
    get refreshes() {
      return refreshes;
    },
    set failure(value) {
      failure = value;
    },
  };
}

function batch(f) {
  return ['one', 'two', 'three'].map((url) =>
    f.client.get(url, {
      headers: { Authorization: `Bearer stale-${url}` },
    })
  );
}

test(
  'concurrent 401s share one refresh and retry with fresh explicit headers',
  { timeout: 2000 },
  async () => {
    const f = fixture();
    const requests = batch(f);
    await f.refreshStarted.promise;
    await f.waiting.promise;
    f.gate.resolve();
    const results = await Promise.all(requests);
    assert.equal(f.refreshes, 1);
    assert.equal(results.length, 3);
    assert.equal(f.attempts.length, 6);
    assert.ok(f.attempts.filter((x) => x.retry).every((x) => x.header === 'Bearer fresh-token'));
    assert.equal(f.client.defaults.headers.common.Authorization, 'Bearer fresh-token');
  }
);

for (const failure of ['http', 'network', 'timeout', 'malformed']) {
  test(
    `refresh ${failure}: all waiters reject, clear stale default, and allow a new attempt`,
    { timeout: 2000 },
    async () => {
      const f = fixture();
      f.failure = failure;
      const settled = Promise.allSettled(batch(f));
      await f.refreshStarted.promise;
      await f.waiting.promise;
      f.gate.resolve();
      const results = await settled;
      assert.equal(f.refreshes, 1);
      assert.equal(f.attempts.length, 3);
      for (const result of results) {
        assert.equal(result.status, 'rejected');
        assert.equal(result.reason.type, 'SESSION_EXPIRED');
        assert.equal(result.reason.status, 401);
        assert.equal(result.reason.message, 'Session expired. Please login again.');
      }
      assert.equal(f.client.defaults.headers.common.Authorization, undefined);
      f.failure = undefined;
      assert.equal((await f.client.get('after-new-login')).status, 200);
      assert.equal(f.refreshes, 2);
    }
  );
}

test('a retried 401 never loops', { timeout: 2000 }, async () => {
  const f = fixture();
  const request = assert.rejects(f.client.get('always-401'), { message: 'Unauthorized' });
  await f.refreshStarted.promise;
  f.gate.resolve();
  await request;
  assert.equal(f.refreshes, 1);
  assert.equal(f.attempts.length, 2);
});

test('login failures do not refresh, including leading slash and query string', async () => {
  const f = fixture();
  await assert.rejects(f.client.post('/auth/login?redirect=home'), { message: 'Unauthorized' });
  assert.equal(f.refreshes, 0);
});

test('errors without config are preserved', async () => {
  const client = axios.create({
    adapter: async () => {
      throw new Error('adapter failed');
    },
  });
  installTokenRefresh(client, 'auth/refresh', 'auth/login');
  await assert.rejects(client.get('anything'), { message: 'adapter failed' });
});

test('cancelling a queued request prevents its retry', { timeout: 2000 }, async () => {
  const f = fixture();
  const cancel = new AbortController();
  const request = f.client.get('one', { signal: cancel.signal });
  const rejected = assert.rejects(request, (error) => axios.isCancel(error));
  await f.refreshStarted.promise;
  cancel.abort();
  f.gate.resolve();
  await rejected;
  assert.equal(f.attempts.length, 1);
});
