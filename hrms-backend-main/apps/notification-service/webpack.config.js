const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
const { join } = require('path');

module.exports = {
  output: {
    path: join(__dirname, '../../dist/apps/notification-service'),
    clean: true,
    ...(process.env.NODE_ENV !== 'production' && {
      devtoolModuleFilenameTemplate: '[absolute-resource-path]',
    }),
  },
  resolve: {
    alias: {
      '@app/shared-core': join(__dirname, '../../libs/shared/core/src/index.ts'),
      '@app/shared-exceptions': join(__dirname, '../../libs/shared/exceptions/src/index.ts'),
      '@app/shared-i18n': join(__dirname, '../../libs/shared/i18n/src/index.ts'),
      '@app/shared-logging': join(__dirname, '../../libs/shared/logging/src/index.ts'),
      '@app/shared/auth': join(__dirname, '../../libs/shared/auth/src/index.ts'),
      '@app/shared/constants': join(__dirname, '../../libs/shared/constants/src/index.ts'),
    },
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',
      main: './src/main.ts',
      tsConfig: './tsconfig.app.json',
      assets: [
        './src/assets',
        {
          glob: '**/*',
          input: join(__dirname, '../../libs/shared/i18n/src/lib/assets'),
          output: 'assets',
        },
      ],
      optimization: false,
      outputHashing: 'none',
      generatePackageJson: true,
      sourceMap: true,
      buildLibsFromSource: true,
    }),
  ],
};
