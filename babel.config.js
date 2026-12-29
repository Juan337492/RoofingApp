const { plugin: gtPlugin } = require('gt-react-native/plugin');
const gtConfig = require('./gt.config.json');

module.exports = function (api) {
  // The plugin adds Intl polyfills for Hermes. Browsers have Intl, so web skips it.
  // Web also uses pure-DOM/canvas animations (shingle-field.web.tsx), so skip
  // worklets and reanimated transforms on web to keep them out of the bundle.
  const isWeb = api.caller((caller) => caller?.platform === 'web');
  return {
    presets: [isWeb ? ['babel-preset-expo', { worklets: false, reanimated: false }] : 'babel-preset-expo'],
    plugins: isWeb
      ? []
      : [
          [
            gtPlugin,
            {
              locales: [gtConfig.defaultLocale, ...gtConfig.locales],
              entryPointFilePath: require.resolve('expo-router/entry'),
            },
          ],
        ],
  };
};
