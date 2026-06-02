const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

if (!config.resolver.sourceExts.includes('mjs')) {
  config.resolver.sourceExts.push('mjs');
}

// @gorhom/bottom-sheet v5 sets "react-native": "src/index.ts" which makes Metro
// try to compile TypeScript source from node_modules. Metro fails to resolve
// .tsx extensions inside that path. Force it to use the pre-compiled output instead.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@gorhom/bottom-sheet') {
    return {
      filePath: path.resolve(
        __dirname,
        'node_modules/@gorhom/bottom-sheet/lib/commonjs/index.js'
      ),
      type: 'sourceFile',
    };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
