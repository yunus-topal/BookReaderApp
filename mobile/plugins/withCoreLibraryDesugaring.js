const { withAppBuildGradle } = require('expo/config-plugins');

// Readium uses java.time and other Java 8+ APIs, which need desugaring in the app module.
module.exports = config =>
  withAppBuildGradle(config, mod => {
    if (!mod.modResults.contents.includes('coreLibraryDesugaring')) {
      mod.modResults.contents += `
android {
    compileOptions {
        coreLibraryDesugaringEnabled true
    }
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.5")
}
`;
    }
    return mod;
  });
