import CopyWebpackPlugin from 'copy-webpack-plugin';
import dotenv from 'dotenv';
import fs from 'fs';
import HtmlWebpackPlugin from 'html-webpack-plugin';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Configuration as WebpackConfiguration } from 'webpack';
import webpack from 'webpack';
import type { Configuration as WebpackDevServerConfiguration } from 'webpack-dev-server';
import printCompilationMessage from './compilation.config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const deps = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')).dependencies;

// The movement form of rmu-mfe-tactical (workspace spec 106, decision 7), located at runtime like the shell locates
// its remotes: from RMU_MFE_TACTICAL_PUBLIC_PATH of the configuration in effect. Inside the shell the container is
// usually loaded already, and it is used as it is.
const tacticalRemote = `promise new Promise((resolve, reject) => {
    const wrap = (container) => ({
      get: (request) => container.get(request),
      init: (scope) => {
        try {
          return container.init(scope);
        } catch (e) {
          // Already initialized.
        }
      },
    });
    if (window.tactical) {
      resolve(wrap(window.tactical));
      return;
    }
    const base = (window.__RMU_CONFIG__ || {}).RMU_MFE_TACTICAL_PUBLIC_PATH;
    if (!base) {
      reject(new Error('RMU_MFE_TACTICAL_PUBLIC_PATH is not configured'));
      return;
    }
    const script = document.createElement('script');
    script.src = base + 'tactical-app.js';
    script.onload = () => {
      if (window.tactical) resolve(wrap(window.tactical));
      else reject(new Error('Remote tactical did not register its container (' + script.src + ')'));
    };
    script.onerror = () => reject(new Error('Remote tactical is not available at ' + script.src));
    document.head.appendChild(script);
  })`;

interface Configuration extends WebpackConfiguration {
  devServer?: WebpackDevServerConfiguration;
}

// Runtime configuration. The keys listed in public/env-config.template.js are not baked into the
// bundle: every `process.env.<KEY>` (in src/ and in rmu-react-shared-lib) is rewritten to read
// window.__RMU_CONFIG__, which env-config.js sets before the bundle runs. The Docker image renders
// the template with envsubst; the dev server serves the same keys from .env.
const envConfigTemplate = fs.readFileSync(path.resolve(__dirname, 'public/env-config.template.js'), 'utf8');
const runtimeConfigKeys = Array.from(envConfigTemplate.matchAll(/\$\{([A-Z0-9_]+)\}/g), (match) => match[1]);
const runtimeConfigDefines = Object.fromEntries(
  runtimeConfigKeys.map((key) => [`process.env.${key}`, `(window.__RMU_CONFIG__ || {})[${JSON.stringify(key)}]`])
);
const renderEnvConfig = (): string =>
  `window.__RMU_CONFIG__ = ${JSON.stringify(Object.fromEntries(runtimeConfigKeys.map((key) => [key, process.env[key] ?? ''])))};\n`;

export default (_env: unknown, argv: { mode?: string }): Configuration => {
  const mode = argv.mode || 'development';
  // `.env.<mode>` overrides the shared `.env` (dotenv keeps the first value it finds).
  dotenv.config({ path: [path.resolve(__dirname, `.env.${mode}`), path.resolve(__dirname, '.env')], quiet: true });
  const port = process.env.PORT ? Number(process.env.PORT) : 8086;
  const development = mode !== 'production';
  return {
    // `main` is the (empty) entry of the remote. The dev server also serves the standalone prototype with simulated
    // data at /: it is not part of the production bundle.
    entry: { main: './src/index.js', ...(development ? { prototype: './prototype/main.ts' } : {}) },
    output: {
      // Workspace spec 091, E5: what changes gets a new name, so nginx can cache it for good.
      filename: mode === 'production' ? '[name].[contenthash].js' : '[name].js',
      chunkFilename: mode === 'production' ? '[name].[contenthash].js' : '[name].js',
      // Chunks load from wherever tactical-board-app.js was loaded (gateway /mfe/tactical-board/, dev server, CDN).
      publicPath: 'auto',
      devtoolNamespace: 'tacticalBoard',
    },

    resolve: {
      extensions: ['.tsx', '.ts', '.jsx', '.js', '.json'],
      // rmu-react-shared-lib is a link: dependency outside this folder: resolve its peer dependencies (react,
      // MUI…) from this app first so the bundle has a single copy of each.
      modules: [path.resolve(__dirname, 'node_modules'), 'node_modules'],
    },

    devServer: {
      allowedHosts: 'all',
      host: '0.0.0.0',
      port,
      historyApiFallback: true,
      // The page is served by the gateway (http://localhost), so HMR connects straight to the dev server.
      client: {
        webSocketURL: `ws://localhost:${port}/ws`,
      },
      setupMiddlewares: (middlewares, devServer) => {
        devServer.app?.get('/env-config.js', (_req, res) => {
          res.type('application/javascript').send(renderEnvConfig());
        });
        return middlewares;
      },
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
        'Access-Control-Allow-Headers': 'X-Requested-With, content-type, Authorization',
      },
      watchFiles: [path.resolve(__dirname, 'src')],
      onListening: function (devServer) {
        if (!devServer) {
          throw new Error('webpack-dev-server is not defined');
        }

        const port =
          devServer.server?.address() && typeof devServer.server.address() === 'object'
            ? (devServer.server.address() as any).port
            : 8086;

        printCompilationMessage('compiling', port);

        devServer.compiler.hooks.done.tap('OutputMessagePlugin', (stats) => {
          setImmediate(() => {
            if (stats.hasErrors()) {
              printCompilationMessage('failure', port);
            } else {
              printCompilationMessage('success', port);
            }
          });
        });
      },
    },

    module: {
      rules: [
        {
          test: /\.m?js/,
          type: 'javascript/auto',
          resolve: {
            fullySpecified: false,
          },
        },
        {
          test: /\.(ts|tsx|js|jsx)$/,
          exclude: /node_modules/,
          use: {
            loader: 'swc-loader',
            options: {
              jsc: {
                parser: { syntax: 'typescript', tsx: true },
                transform: { react: { runtime: 'automatic' } },
                target: 'es2020',
              },
            },
          },
        },
        { test: /\.(webp|jpg|jpeg|png|gif)$/i, type: 'asset/resource' },
      ],
    },

    plugins: [
      new CopyWebpackPlugin({
        patterns: [
          {
            from: path.resolve(__dirname, 'public'),
            to: path.resolve(__dirname, 'dist'),
          },
        ],
      }),
      new (webpack as any).container.ModuleFederationPlugin({
        name: 'tacticalBoard',
        filename: 'tactical-board-app.js',
        exposes: {
          './TacticalBoardApp': './src/App.tsx',
        },
        remotes: {
          tactical: tacticalRemote,
        },
        shared: {
          react: { singleton: true, requiredVersion: deps.react },
          'react-dom': { singleton: true, requiredVersion: deps['react-dom'] },
          'react-router-dom': { singleton: true, requiredVersion: deps['react-router-dom'] },
          '@mui/material': { singleton: true, requiredVersion: deps['@mui/material'] },
          '@emotion/react': { singleton: true, requiredVersion: deps['@emotion/react'] },
          '@emotion/styled': { singleton: true, requiredVersion: deps['@emotion/styled'] },
          'react-oidc-context': { singleton: true, requiredVersion: deps['react-oidc-context'] },
          'oidc-client-ts': { singleton: true, requiredVersion: deps['oidc-client-ts'] },
          i18next: { singleton: true, requiredVersion: deps.i18next },
          'react-i18next': { singleton: true, requiredVersion: deps['react-i18next'] },
          '@tanstack/react-query': { singleton: true, requiredVersion: deps['@tanstack/react-query'] },
        },
      }),
      new webpack.DefinePlugin(runtimeConfigDefines),
      ...(development
        ? [new HtmlWebpackPlugin({ template: './prototype/index.html', chunks: ['prototype'] })]
        : []),
    ],
  };
};
