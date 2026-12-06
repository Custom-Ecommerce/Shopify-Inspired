"use client";

import { ArticleForm } from "@/components/dashboard/ArticleForm";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";

export default function NewArticlePage() {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader title="New Article" />
      <ArticleForm />
    </div>
  );
}
