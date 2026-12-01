"use client";

import { useActionState } from "react";
import { getDictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/locales";
import { initialFormState } from "@/domains/identity/model/auth";
import { updateProfile } from "@/domains/identity/actions";
import { Button } from "@/ui/button";
import { Field } from "@/ui/field";

export function ProfileForm({
  locale,
  displayName,
}: {
  locale: Locale;
  displayName: string;
}) {
  const t = getDictionary(locale);
  const [state, action, pending] = useActionState(
    updateProfile,
    initialFormState,
  );
  return (
    <form action={action} className="form-stack" aria-busy={pending}>
      <Field
        id="displayName"
        name="displayName"
        label={t.auth.name}
        defaultValue={state.displayName ?? displayName}
        required
        maxLength={60}
        autoComplete="nickname"
        hint={t.account.nameHelp}
      />
      {state.status === "error" && state.error && (
        <p role="alert" className="notice notice-error">
          {t.auth.errors[state.error]}
        </p>
      )}
      {state.status === "success" && (
        <p role="status" className="notice">
          {t.account.saved}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? t.common.saving : t.common.save}
      </Button>
    </form>
  );
}
