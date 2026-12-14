const { withGradleProperties } = require('expo/config-plugins');

// Isolate R8-related AndroidX WorkManager startup failures in preview builds.
module.exports = function withPreviewStartupCheck(config) {
  return withGradleProperties(config, config => {
    const keys = [
      'android.enableMinifyInReleaseBuilds',
      'android.enableShrinkResourcesInReleaseBuilds',
    ];
    config.modResults = config.modResults.filter(
      item => item.type !== 'property' || !keys.includes(item.key)
    );
    for (const key of keys) {
      config.modResults.push({ type: 'property', key, value: 'false' });
    }
    return config;
  });
};
