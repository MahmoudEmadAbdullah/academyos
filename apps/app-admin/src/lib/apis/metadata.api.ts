import { PUBLIC_API_ENDPOINT } from "@/lib/constants/api.constant";
import type { Country } from "@academyos/frontend-shared/lib/types/metadata";

const COUNTRIES = `
  query Countries($input: ApiFindAllCountriesInput) {
    countries(input: $input) {
      data { _id name code phonekey active image { image imageUrl } }
    }
  }
`;

export async function getCountries(): Promise<Country[]> {
  const response = await fetch(PUBLIC_API_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: COUNTRIES, variables: { input: { active: true, limit: 100, sort: "name" } } }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("تعذّر تحميل قائمة الدول.");

  const body = (await response.json()) as { data?: { countries: { data: Country[] } }; errors?: { message: string }[] };
  if (!body.data) throw new Error(body.errors?.[0]?.message ?? "تعذّر تحميل قائمة الدول.");
  return body.data.countries.data;
}
