import { Headset } from "lucide-react";

/**
 * Support promises. Only what the owner has confirmed. Sprint 15 phase 1: the "priority WhatsApp support" card is gone (the pricing page shows the support
 * each plan lists, from the real plan data), and so is the example chat.
 */
export const SUPPORT_HIGHLIGHTS = [
  {
    id: "local",
    icon: Headset,
    title: "Support in Urdu and English",
    description: "Ask us about setting up your store, your orders and Cash on Delivery. You can write to us in Urdu or English.",
  },
] as const;
