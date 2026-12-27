const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Menandatangani build release dengan keystore milik tim.
 *
 * Lokasi keystore dan kata sandinya dibaca Gradle dari ~/.gradle/gradle.properties
 * (atau variabel lingkungan ORG_GRADLE_PROJECT_*), jadi tidak pernah masuk repo:
 *   UANGKU_STORE_FILE, UANGKU_STORE_PASSWORD, UANGKU_KEY_ALIAS, UANGKU_KEY_PASSWORD
 *
 * Tanpa properti itu, build release tetap jalan memakai debug keystore.
 */
module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let gradle = cfg.modResults.contents;
    if (gradle.includes('UANGKU_STORE_FILE')) return cfg;

    const withConfig = gradle.replace(
      /signingConfigs \{\n/,
      `signingConfigs {
        if (project.hasProperty('UANGKU_STORE_FILE')) {
            release {
                storeFile file(UANGKU_STORE_FILE)
                storePassword UANGKU_STORE_PASSWORD
                keyAlias UANGKU_KEY_ALIAS
                keyPassword UANGKU_KEY_PASSWORD
            }
        }
`,
    );
    const withRelease = withConfig.replace(
      /(release \{\n(?:\s*\/\/.*\n)*\s*)signingConfig signingConfigs\.debug/,
      "$1signingConfig project.hasProperty('UANGKU_STORE_FILE') ? signingConfigs.release : signingConfigs.debug",
    );
    if (withConfig === gradle || withRelease === withConfig) {
      throw new Error('with-release-signing: format build.gradle berubah, plugin perlu disesuaikan.');
    }
    cfg.modResults.contents = withRelease;
    return cfg;
  });
};
