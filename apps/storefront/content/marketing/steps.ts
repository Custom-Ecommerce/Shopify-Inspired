import type { MarketingPaymentCopy } from "@/lib/marketing-payments";

export interface StepItem {
  title: string;
  description: string;
}

/** The last step's payment wording comes from lib/marketing-payments.ts (it follows the platform's card switch), never typed here. */
export function buildSteps(payments: MarketingPaymentCopy): StepItem[] {
  return [
    {
      title: "Sign up and set up",
      description: "Create your account and choose a theme. Then customize it to match your brand.",
    },
    {
      title: "Add your products",
      description: "Upload your products, set your prices, and organize your catalog with categories.",
    },
    {
      title: "Start receiving orders",
      description: payments.stepReceiveOrdersDescription,
    },
  ];
}
