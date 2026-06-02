module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      [
        'babel-preset-expo',
        {
          // pdfjs-dist usa import.meta — Hermes exige este polyfill (Expo SDK 54).
          unstable_transformImportMeta: true,
        },
      ],
    ],
  };
};
