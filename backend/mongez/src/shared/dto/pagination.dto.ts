import { IsOptional, IsInt, Min, Max } from 'class-validator';
import { Transform } from 'class-transformer';

function parseOptionalInt(value: unknown, fallback: number) {
  if (value === undefined || value === null || value === '') {
    return fallback;
  }

  const parsed = parseInt(String(value), 10);
  return Number.isNaN(parsed) ? value : parsed;
}

export class PaginationDto {
  @IsOptional()
  @Transform(({ value }) => parseOptionalInt(value, 1))
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Transform(({ value }) => parseOptionalInt(value, 20))
  @IsInt()
  @Min(1)
  @Max(500)
  limit: number = 20;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export function paginate<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): PaginatedResponse<T> {
  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}
