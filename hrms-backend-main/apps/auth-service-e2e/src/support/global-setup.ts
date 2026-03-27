import { waitForPortOpen } from '@nx/node/utils';

/* eslint-disable */
declare global {
  var __TEARDOWN_MESSAGE__: string | undefined;
}

module.exports = async function () {
  console.log('\nSetting up auth-service e2e...\n');

  const host = process.env.HOST ?? 'localhost';
  const port = process.env.PORT ? Number(process.env.PORT) : 8002;
  await waitForPortOpen(port, { host });

  globalThis.__TEARDOWN_MESSAGE__ = '\nTearing down auth-service e2e...\n';
};
