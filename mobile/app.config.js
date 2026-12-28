// Adds to app.json. Plain http is allowed only in local test builds (KUPA_ALLOW_HTTP=1).
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []).filter((p) => p !== 'expo-build-properties'),
    ['expo-build-properties', { android: { usesCleartextTraffic: process.env.KUPA_ALLOW_HTTP === '1' } }],
  ],
});
