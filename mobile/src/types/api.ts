export type PageResponse<T> = {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
};

export type ProblemDetail = {
  title?: string;
  detail?: string;
  status?: number;
  type?: string;
};

