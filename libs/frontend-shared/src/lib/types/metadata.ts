export type Currency = {
  _id: string;
  title: string;
  currencyCode: string;
  currencySymbol: string;
  active: boolean;
};

export type Country = {
  _id: string;
  name: string;
  code: string;
  phonekey?: string | null;
  capital?: string | null;
  continent?: string | null;
  active: boolean;
  image: { image: string; imageUrl?: string | null };
  currency?: Currency | null;
};

export type City = {
  _id: string;
  name: string;
  description?: string | null;
  active: boolean;
  coordinates?: number[] | null;
  country?: Country | null;
};

export type PaginationInfo = {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
};

export type ListResponse<T> = {
  success: boolean;
  message: string;
  data: T[];
  pagination: PaginationInfo;
};
