import { killPort } from '@nx/node/utils';
/* eslint-disable */

declare global {
  var __TEARDOWN_MESSAGE__: string | undefined;
}

module.exports = async function () {
  const port = process.env.PORT ? Number(process.env.PORT) : 8004;
  await killPort(port);
  console.log(globalThis.__TEARDOWN_MESSAGE__);
};
