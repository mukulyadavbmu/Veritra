import { z } from "zod";

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  sort: z.string().trim().min(1).optional(),
  direction: z.enum(["asc", "desc"]).default("desc")
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export type PaginatedResult<T> = {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    sort?: string;
    direction: "asc" | "desc";
  };
};

export function parsePagination(query: unknown, allowedSorts: readonly string[], defaultSort = "createdAt") {
  const parsed = paginationQuerySchema.parse(query);
  const sort = parsed.sort && allowedSorts.includes(parsed.sort) ? parsed.sort : defaultSort;
  return {
    ...parsed,
    sort,
    skip: (parsed.page - 1) * parsed.limit,
    take: parsed.limit,
    orderBy: { [sort]: parsed.direction } as Record<string, "asc" | "desc">
  };
}

export function paginated<T>(data: T[], total: number, pagination: ReturnType<typeof parsePagination>): PaginatedResult<T> {
  return {
    data,
    meta: {
      page: pagination.page,
      limit: pagination.limit,
      total,
      totalPages: Math.ceil(total / pagination.limit),
      sort: pagination.sort,
      direction: pagination.direction
    }
  };
}
