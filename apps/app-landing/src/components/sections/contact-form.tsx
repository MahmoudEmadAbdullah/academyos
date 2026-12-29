"use client";

import { type FormEvent, useState } from "react";
import { IconAlertCircle, IconCircleCheck, IconLoader2, IconSend } from "@easy-edu/icons";

import type { ContactResult } from "@/lib/support-channels";

type Labels = {
  name: string;
  email: string;
  phone: string;
  phonePrefix: string;
  phoneHint: string;
  message: string;
  messageHint: string;
  required: string;
  submit: string;
  sending: string;
  successTitle: string;
  successText: string;
  again: string;
  failed: string;
  invalidPhone: string;
  invalidEmail: string;
};

const NAME_MAX = 80;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 2000;

export function ContactForm({ locale, labels }: { locale: string; labels: Labels }) {
  const [round, setRound] = useState(0);
  return <Form key={round} locale={locale} labels={labels} onAgain={() => setRound((value) => value + 1)} />;
}

function Form({ locale, labels, onAgain }: { locale: string; labels: Labels; onAgain: () => void }) {
  const [state, setState] = useState<ContactResult | { status: "idle" }>({ status: "idle" });
  const [pending, setPending] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true);
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...fields, locale }),
      });
      setState((await response.json()) as ContactResult);
    } catch {
      setState({ status: "error", message: null });
    } finally {
      setPending(false);
    }
  };

  if (state.status === "success") {
    return (
      <div className="ct-done" role="status">
        <IconCircleCheck className="ct-done-icon" stroke={1.6} aria-hidden="true" />
        <h3>{labels.successTitle}</h3>
        <p>{labels.successText}</p>
        <button type="button" className="btn btn-o" onClick={onAgain}>
          {labels.again}
        </button>
      </div>
    );
  }

  const error = state.status === "error" ? state : null;
  const fieldError = error?.field;

  return (
    <form onSubmit={submit} className="ct-form">
      <div className="ct-trap" aria-hidden="true">
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="ct-row">
        <label className="ct-field">
          <span>
            {labels.name} <em aria-hidden="true">*</em>
          </span>
          <input name="name" dir="auto" required maxLength={NAME_MAX} autoComplete="name" disabled={pending} />
        </label>

        <label className="ct-field">
          <span>
            {labels.email} <em aria-hidden="true">*</em>
          </span>
          <input
            name="email"
            type="email"
            dir="ltr"
            required
            maxLength={200}
            autoComplete="email"
            disabled={pending}
            aria-invalid={fieldError === "email" || undefined}
          />
          {fieldError === "email" && <small className="ct-err">{labels.invalidEmail}</small>}
        </label>
      </div>

      <label className="ct-field">
        <span>
          {labels.phone} <em aria-hidden="true">*</em>
        </span>
        <span className="ct-phone" dir="ltr" data-invalid={fieldError === "phone" || undefined}>
          <span className="ct-phone-key" title={labels.phonePrefix}>
            +20
          </span>
          <input
            name="phone"
            type="tel"
            inputMode="tel"
            required
            maxLength={14}
            autoComplete="tel-national"
            placeholder="10 1234 5678"
            disabled={pending}
            aria-invalid={fieldError === "phone" || undefined}
            aria-describedby="ct-phone-hint"
          />
        </span>
        <small id="ct-phone-hint" className={fieldError === "phone" ? "ct-err" : "ct-hint"}>
          {fieldError === "phone" ? (
            labels.invalidPhone
          ) : (
            <>
              {labels.phoneHint} <bdi dir="ltr">10 1234 5678</bdi>
            </>
          )}
        </small>
      </label>

      <label className="ct-field">
        <span>
          {labels.message} <em aria-hidden="true">*</em>
        </span>
        <textarea name="message" dir="auto" required minLength={MESSAGE_MIN} maxLength={MESSAGE_MAX} rows={5} disabled={pending} />
        <small className="ct-hint">{labels.messageHint}</small>
      </label>

      {error && !error.field && (
        <p className="ct-alert" role="alert">
          <IconAlertCircle className="i" aria-hidden="true" />
          {error.message ?? labels.failed}
        </p>
      )}

      <div className="ct-actions">
        <button type="submit" className="btn btn-p" disabled={pending}>
          {pending ? <IconLoader2 className="i ct-spin" aria-hidden="true" /> : <IconSend className="i ct-send" aria-hidden="true" />}
          {pending ? labels.sending : labels.submit}
        </button>
        <span className="ct-hint">{labels.required}</span>
      </div>
    </form>
  );
}
