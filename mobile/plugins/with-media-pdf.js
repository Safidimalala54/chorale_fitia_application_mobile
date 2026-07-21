const {
  AndroidConfig,
  WarningAggregator,
  createRunOncePlugin,
  withAndroidManifest,
  withAppBuildGradle,
  withStringsXml,
} = require('expo/config-plugins');
const { mergeContents } = require('@expo/config-plugins/build/utils/generateCode');

const packagingOptions = `
    packagingOptions {
        pickFirst 'lib/x86/libc++_shared.so'
        pickFirst 'lib/x86_64/libjsc.so'
        pickFirst 'lib/arm64-v8a/libjsc.so'
        pickFirst 'lib/arm64-v8a/libc++_shared.so'
        pickFirst 'lib/x86_64/libc++_shared.so'
        pickFirst 'lib/armeabi-v7a/libc++_shared.so'
    }
`;

function withPdfPackaging(config) {
  return withAppBuildGradle(config, (result) => {
    if (result.modResults.language !== 'groovy') {
      WarningAggregator.addWarningAndroid(
        'with-media-pdf',
        "La configuration automatique de react-native-pdf attend un build.gradle Groovy.",
      );
      return result;
    }

    result.modResults.contents = mergeContents({
      tag: 'fitia-react-native-pdf-packaging-options',
      src: result.modResults.contents,
      newSrc: packagingOptions,
      anchor: /android(?:\s+)?\{/,
      offset: 1,
      comment: '//',
    }).contents;
    return result;
  });
}

function withBlobProvider(config) {
  config = withAndroidManifest(config, (result) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(result.modResults);
    application.provider = application.provider || [];

    if (
      !application.provider.some(
        (provider) => provider.$['android:name'] === 'com.facebook.react.modules.blob.BlobProvider',
      )
    ) {
      application.provider.push({
        $: {
          'android:name': 'com.facebook.react.modules.blob.BlobProvider',
          'android:authorities': '@string/blob_provider_authority',
          'android:exported': 'false',
        },
      });
    }
    return result;
  });

  return withStringsXml(config, (result) => {
    result.modResults.resources.string = result.modResults.resources.string || [];
    const strings = result.modResults.resources.string;
    let authority = strings.find((item) => item.$.name === 'blob_provider_authority');

    if (!authority) {
      authority = { _: '', $: { name: 'blob_provider_authority' } };
      strings.push(authority);
    }
    authority._ = `${result.android?.package}.blobs`;
    return result;
  });
}

function withMediaPdf(config) {
  return withBlobProvider(withPdfPackaging(config));
}

module.exports = createRunOncePlugin(withMediaPdf, 'fitia-media-pdf', '1.0.0');
