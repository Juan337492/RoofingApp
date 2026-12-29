const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// See src/i18n/gt-react-native.ts (native) and src/i18n/gt-react-native.web.ts (web).
const gtNativeShim = path.resolve(__dirname, 'src/i18n/gt-react-native.ts');
const gtWebShim = path.resolve(__dirname, 'src/i18n/gt-react-native.web.tsx');
const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'gt-react-native') {
    return { type: 'sourceFile', filePath: platform === 'web' ? gtWebShim : gtNativeShim };
  }
  return (resolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;
