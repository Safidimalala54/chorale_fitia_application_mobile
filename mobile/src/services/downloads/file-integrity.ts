import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';

export type IntegrityAlgorithm = 'md5' | 'sha1' | 'sha256';

export async function hashLocalFile(uri: string, algorithm: IntegrityAlgorithm) {
  const file = new File(uri);
  const digest = await Crypto.digest(toExpoAlgorithm(algorithm), await file.bytes());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function toExpoAlgorithm(algorithm: IntegrityAlgorithm) {
  switch (algorithm) {
    case 'md5':
      return Crypto.CryptoDigestAlgorithm.MD5;
    case 'sha1':
      return Crypto.CryptoDigestAlgorithm.SHA1;
    default:
      return Crypto.CryptoDigestAlgorithm.SHA256;
  }
}
