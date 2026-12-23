// The release workflow sets APP_VERSION and APP_VERSION_CODE. Everything else builds the test app,
// which has its own id, so that it can be installed next to the released one.
module.exports = ({ config }) => {
  const { APP_VERSION, APP_VERSION_CODE } = process.env;
  if (!APP_VERSION) return config;

  return {
    ...config,
    name: 'Book Reader',
    version: APP_VERSION,
    android: {
      ...config.android,
      package: 'com.bookreaderapp.reader',
      versionCode: Number(APP_VERSION_CODE),
      // The test app's icon is orange, so that the two can be told apart.
      adaptiveIcon: { ...config.android.adaptiveIcon, backgroundColor: '#4338ca' },
    },
  };
};
