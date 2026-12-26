// Type shared by every port that lists records with cursor pagination
// (keyset pagination): instead of "page 3, 20 per page" (offset), each page
// points to the next record starting from the last item already seen. This
// avoids the classic offset-pagination problem on a table that receives
// inserts (a repeated/skipped record when the data changes between pages).
export type Page<T> = {
  items: T[];
  nextCursor: string | null;
};

export type PaginationParams = {
  cursor?: string;
  limit: number;
};
