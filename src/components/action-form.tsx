"use client";

import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/app/actions";

const MAX_FILE = 4 * 1024 * 1024;

export function ActionForm({
  action,
  confirm: question,
  className,
  children,
}: {
  action: (state: FormState, form: FormData) => Promise<FormState>;
  confirm?: string;
  className?: string;
  children: ReactNode;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  const [fileError, setFileError] = useState("");

  // Свой onSubmit: со встроенным React очистил бы поля и после ошибки.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || (question && !window.confirm(question))) return;
    const form = new FormData(event.currentTarget);
    const tooBig = [...form.values()].some((value) => value instanceof File && value.size > MAX_FILE);
    setFileError(tooBig ? "Файл больше 4 МБ." : "");
    if (!tooBig) startTransition(() => dispatch(form));
  }

  const error = fileError || (!pending && state.error);
  return (
    <form action={dispatch} onSubmit={submit} className={className} aria-busy={pending}>
      {children}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <p role="status" className="text-sm text-muted empty:hidden">
        {pending ? "Сохраняю…" : state.done && !error ? "Готово" : ""}
      </p>
    </form>
  );
}
