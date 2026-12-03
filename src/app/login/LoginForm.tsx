"use client";
import { useActionState } from "react";
import { Button, Field, Input, Notice } from "@/components/ui";
import { signIn } from "./actions";

export function LoginForm({ removed }: { removed: boolean }) {
  const [state, action, pending] = useActionState(signIn, { error: null as string | null });
  return (
    <form
      action={action}
      className="flex flex-col gap-4"
      onSubmit={() => {
        // play the boot sequence again once the sign-in lands
        try {
          sessionStorage.removeItem("cubyc-boot");
        } catch {}
      }}
    >
      {removed ? <Notice tone="bad">Your access has been removed. Contact the team lead.</Notice> : null}
      <Field label="Email">
        <Input name="email" type="email" autoComplete="username" required autoFocus />
      </Field>
      <Field label="Password" error={state.error}>
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>
      <Button variant="primary" type="submit" disabled={pending} className="mt-1 h-11">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
