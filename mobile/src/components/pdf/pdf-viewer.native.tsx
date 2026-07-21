import Pdf from 'react-native-pdf';

import type { PdfViewerProps } from '@/components/pdf/pdf-viewer.types';

export function PdfViewer({ uri, page, onLoadComplete, onPageChanged, onError }: PdfViewerProps) {
  return (
    <Pdf
      enablePaging={false}
      horizontal={false}
      onError={(error) => onError(error instanceof Error ? error.message : String(error))}
      onLoadComplete={(pages) => onLoadComplete(pages)}
      onPageChanged={(nextPage) => onPageChanged(nextPage)}
      page={page}
      source={{ uri, cache: false }}
      style={{ flex: 1 }}
      trustAllCerts={false}
    />
  );
}
