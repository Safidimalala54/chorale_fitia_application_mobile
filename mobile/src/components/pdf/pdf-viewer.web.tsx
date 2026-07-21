import { createElement, useEffect } from 'react';

import type { PdfViewerProps } from '@/components/pdf/pdf-viewer.types';

export function PdfViewer({ uri, page, onLoadComplete, onPageChanged }: PdfViewerProps) {
  useEffect(() => {
    onLoadComplete(1);
    onPageChanged(1);
  }, [onLoadComplete, onPageChanged, uri]);

  return createElement('iframe', {
    src: `${uri}#page=${page}&view=FitH`,
    title: 'Lecteur de partition PDF',
    style: {
      backgroundColor: '#ffffff',
      border: 0,
      height: '100%',
      width: '100%',
    },
  });
}
