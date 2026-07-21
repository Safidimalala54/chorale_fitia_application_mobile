import ReactNativeBlobUtil from 'react-native-blob-util';

import type { IntegrityAlgorithm } from '@/services/downloads/file-integrity';

export function hashLocalFile(uri: string, algorithm: IntegrityAlgorithm) {
  return ReactNativeBlobUtil.fs.hash(uri, algorithm);
}
