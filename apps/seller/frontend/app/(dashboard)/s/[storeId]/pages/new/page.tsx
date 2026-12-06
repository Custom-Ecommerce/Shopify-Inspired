"use client";

import { PageForm } from "@/components/dashboard/PageForm";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";

export default function NewPagePage() {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader title="New page" />
      <PageForm />
    </div>
  );
}
