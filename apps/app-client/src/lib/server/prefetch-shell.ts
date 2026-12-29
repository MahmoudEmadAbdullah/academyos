import { dehydrate, QueryClient, type DehydratedState } from "@tanstack/react-query";

import { authedRequest } from "@/lib/apis/graphql-client";
import type { ShellQuery } from "@/lib/queries/shell-queries";
import type { PlatformAccess } from "@/lib/types/platforms";

import { can } from "./get-platform";

const SHELL_BUDGET_MS = 1_500;

export async function prefetchShell(
  queries: ShellQuery<unknown>[],
  options: { platform: string | null; access?: PlatformAccess | null },
): Promise<DehydratedState> {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const allowed = queries.filter((query) => !query.action || (options.access !== undefined && can(options.access, query.action)));

  await Promise.all(
    allowed.map((query) =>
      Promise.race([
        client.prefetchQuery({
          queryKey: query.queryKey,
          queryFn: () => authedRequest<never>(query.document, undefined, { platform: options.platform }).then(query.select),
        }),
        new Promise((resolve) => setTimeout(resolve, SHELL_BUDGET_MS)),
      ]),
    ),
  );

  return dehydrate(client, { shouldDehydrateQuery: (query) => query.state.status === "success" });
}
