"use client";

import { ProductForm } from "@/components/dashboard/ProductForm";
import { PageHeader } from "@/components/dashboard/shared/PageHeader";

export default function NewProductPage() {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageHeader title="Add Product" />
      <ProductForm />
    </div>
  );
}
