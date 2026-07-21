import { environment } from '@/config/environment';

export function toAbsoluteMediaUrl(value: string | null) {
  if (!value) {
    return null;
  }
  if (/^(https?:|file:|content:|blob:|data:)/i.test(value)) {
    return value;
  }
  return `${environment.apiUrl}${value.startsWith('/') ? '' : '/'}${value}`;
}
