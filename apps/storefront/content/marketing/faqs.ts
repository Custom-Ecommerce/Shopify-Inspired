import type { MarketingPaymentCopy } from "@/lib/marketing-payments";

/** Home and /pricing FAQ. The payment answer comes from lib/marketing-payments.ts (it follows the platform's card switch), never typed here. Only statements the product supports (Sprint 15 phase 1: each checked against the code). Owner to confirm fee terms (see REDESIGN_STATUS.md). */
export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export function buildFaqs(payments: MarketingPaymentCopy): FaqItem[] {
  return [
    {
      id: "item-1",
      question: "Do I need technical knowledge to set up Markazify?",
      answer:
        "No coding is needed. You create your store from the seller dashboard, choose a theme and add your products.",
    },
    {
      id: "item-2",
      question: "How does Cash on Delivery work?",
      answer:
        payments.faqCashOnDeliveryAnswer,
    },
    {
      id: "item-3",
      question: "Can I use my own custom domain?",
      answer:
        "Yes, on plans that include a custom domain you can connect your own, such as yourbrand.pk. The pricing page shows which plans include it.",
    },
    {
      id: "item-4",
      question: "What does it cost?",
      answer:
        "The plan prices are on the pricing page, in PKR. Ask our team through the contact page if you want to know about any other charges before you start.",
    },
  ];
}
