import { publicRequest } from "./graphql-client";
import type { Country, Currency, ListResponse } from "@academyos/frontend-shared/lib/types/metadata";

const COUNTRY_FIELDS = `_id name code phonekey active image { image imageUrl }`;

const COUNTRIES = `
  query Countries($input: ApiFindAllCountriesInput) {
    countries(input: $input) {
      success
      message
      data { ${COUNTRY_FIELDS} }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

const MAX_PAGE_SIZE = 100;

const MAX_PAGES = 5;

export const getCountriesPage = (params?: {
  search?: string;
  limit?: number;
  page?: number;
}) =>
  publicRequest<{ countries: ListResponse<Country> }>(COUNTRIES, {
    input: {
      active: true,
      limit: Math.min(params?.limit ?? MAX_PAGE_SIZE, MAX_PAGE_SIZE),
      page: params?.page ?? 1,
      search: params?.search,
      sort: "name",
    },
  }).then((data) => data.countries);

export async function getCountries(): Promise<Country[]> {
  return collectAllPages(getCountriesPage);
}

async function collectAllPages<T>(
  fetchPage: (params: { page: number }) => Promise<ListResponse<T>>,
): Promise<T[]> {
  const first = await fetchPage({ page: 1 });

  const totalPages = Math.min(first.pagination?.totalPages ?? 1, MAX_PAGES);
  if (totalPages <= 1) return first.data;

  const rest = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) =>
      fetchPage({ page: index + 2 }),
    ),
  );

  return [first, ...rest].flatMap((page) => page.data);
}

const CURRENCY_FIELDS = `_id title currencyCode currencySymbol active`;

const CURRENCIES = `
  query Currencies($input: ApiFindAllCurrenciesInput) {
    currencies(input: $input) {
      success
      message
      data { ${CURRENCY_FIELDS} }
      pagination { page limit totalItems totalPages hasNext hasPrev }
    }
  }
`;

const CURRENCY_BY_COUNTRY = `
  query CurrencyByCountry($country: ID!) {
    currencyByCountry(country: $country) {
      success
      message
      currency { ${CURRENCY_FIELDS} }
    }
  }
`;

const getCurrenciesPage = (params: { page: number }) =>
  publicRequest<{ currencies: ListResponse<Currency> }>(CURRENCIES, {
    input: {
      active: true,
      limit: MAX_PAGE_SIZE,
      page: params.page,
      sort: "title",
    },
  }).then((data) => data.currencies);

export const getCurrencies = (): Promise<Currency[]> =>
  collectAllPages(getCurrenciesPage);

export const getCurrencyByCountry = (country: string) =>
  publicRequest<{ currencyByCountry: { success: boolean; currency: Currency } }>(
    CURRENCY_BY_COUNTRY,
    { country },
  ).then((data) => data.currencyByCountry.currency);
