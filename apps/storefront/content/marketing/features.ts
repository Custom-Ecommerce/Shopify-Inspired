/**
 * The seven order statuses the product really has (packages/contracts, STOREFRONT_ORDER_STATUSES), in the order an order moves through them. The drawing of the order
 * flow on the home page ("Picture: Order flow" of a Home highlights row) shows these. Sprint 15 phase 3: the home-page rows and the Features page cards are no longer typed
 * here: they are the admin-managed site content (the verified copy of Sprint 15 phase 1 is its seed, packages/contracts/src/site-content-seed.ts).
 */
export const ORDER_FLOW_STATUSES = ["Pending", "Confirmed", "Processing", "Dispatched", "Delivered"] as const;
