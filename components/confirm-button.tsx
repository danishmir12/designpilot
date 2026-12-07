"use client";
import { useTransition } from "react";
import { Button } from "@/components/ui";

export function ConfirmButton({
  action,
  message,
  children,
  variant = "danger",
}: {
  action: () => Promise<void>;
  message: string;
  children: React.ReactNode;
  variant?: "danger" | "secondary" | "ghost";
}) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant={variant}
      disabled={pending}
      onClick={() => { if (confirm(message)) start(() => action()); }}
    >
      {pending ? "Working…" : children}
    </Button>
  );
}
