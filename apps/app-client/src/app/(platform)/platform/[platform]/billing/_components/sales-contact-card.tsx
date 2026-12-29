"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { IconAlertCircle, IconCircleCheck, IconHeadset } from "@easy-edu/icons";

import { IconBadge } from "@/components/custom/icon-badge";
import { Alert, AlertDescription } from "@academyos/frontend-shared/components/ui/alert";
import { Button } from "@academyos/frontend-shared/components/ui/button";
import { Spinner } from "@academyos/frontend-shared/components/ui/spinner";
import { useFetch } from "@/hooks/core/use-fetch";

import REQUEST_SALES_CONTACT from "../_graphql/request-sales-contact";

const TOPICS = ["pricing", "custom_plan", "setup_help"] as const;
type Topic = (typeof TOPICS)[number];

export function SalesContactCard() {
  const t = useTranslations("billing.salesContact");
  const fetchQuery = useFetch();
  const [topic, setTopic] = useState<Topic>("pricing");
  const request = useMutation({
    mutationFn: () =>
      fetchQuery<{ requestSalesContact: { message: string } }>({ query: REQUEST_SALES_CONTACT, variables: { input: { topic } } }).then(
        (data) => data.requestSalesContact,
      ),
  });

  return (
    <section className="flex flex-col gap-4 rounded-3xl border bg-card p-6 sm:flex-row sm:items-center">
      <IconBadge icon={request.isSuccess ? IconCircleCheck : IconHeadset} size="lg" />
      <div className="min-w-0 flex-1 space-y-1">
        <h2 className="font-semibold">{request.isSuccess ? t("doneTitle") : t("title")}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">{request.isSuccess ? t("doneBody") : t("body")}</p>
        {!request.isSuccess && (
          <div className="flex flex-wrap gap-2 pt-2" role="radiogroup" aria-label={t("topicLabel")}>
            {TOPICS.map((value) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={topic === value}
                onClick={() => setTopic(value)}
                className={
                  topic === value
                    ? "rounded-full border border-primary bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground"
                    : "rounded-full border bg-background px-3.5 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                }
              >
                {t(`topic.${value}`)}
              </button>
            ))}
          </div>
        )}
        {request.error && (
          <Alert variant="destructive" className="mt-2">
            <IconAlertCircle />
            <AlertDescription>{request.error.message}</AlertDescription>
          </Alert>
        )}
      </div>
      {!request.isSuccess && (
        <Button size="lg" disabled={request.isPending} onClick={() => request.mutate()}>
          {request.isPending && <Spinner />}
          {t("cta")}
        </Button>
      )}
    </section>
  );
}
