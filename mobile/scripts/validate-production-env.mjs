const profile = process.env.EAS_BUILD_PROFILE ?? process.argv[2] ?? 'production';

if (profile !== 'production') {
  console.log(`Validation production ignorée pour le profil ${profile}.`);
  process.exit(0);
}

const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
const errors = [];

if (!apiUrl) {
  errors.push('EXPO_PUBLIC_API_URL doit être définie.');
} else {
  try {
    const parsed = new URL(apiUrl);
    if (parsed.protocol !== 'https:') {
      errors.push('EXPO_PUBLIC_API_URL doit utiliser HTTPS en production.');
    }
    if (['localhost', '127.0.0.1', '10.0.2.2'].includes(parsed.hostname)) {
      errors.push('EXPO_PUBLIC_API_URL ne peut pas cibler une adresse locale en production.');
    }
  } catch {
    errors.push('EXPO_PUBLIC_API_URL doit être une URL valide.');
  }
}

if (errors.length > 0) {
  console.error(errors.map((message) => `- ${message}`).join('\n'));
  process.exit(1);
}

console.log(`Configuration production mobile validée pour ${apiUrl}.`);
