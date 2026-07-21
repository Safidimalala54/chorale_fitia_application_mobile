export type PdfViewerProps = {
  uri: string;
  page: number;
  onLoadComplete: (numberOfPages: number) => void;
  onPageChanged: (page: number) => void;
  onError: (message: string) => void;
};
