import { randomInt } from "node:crypto";
import type { Collection } from "mongodb";
import type { OrderRecord } from "@/lib/store";

let indexesReady: Promise<void> | undefined;

export function generateOrderNumber() {
  return String(randomInt(1_000_000_000, 10_000_000_000));
}

export function ensureOrderIndexes(orders: Collection<OrderRecord>) {
  indexesReady ??= Promise.all([
    orders.createIndex({ orderNumber: 1 }, {
      unique: true,
      name: "new_order_number_unique",
      partialFilterExpression: { orderNumberVersion: 2 },
    }),
    orders.createIndex({ razorpayOrderId: 1 }, {
      unique: true,
      name: "razorpay_order_unique",
      partialFilterExpression: { razorpayOrderId: { $type: "string" } },
    }),
    orders.createIndex({ razorpayPaymentId: 1 }, {
      unique: true,
      name: "razorpay_payment_unique",
      partialFilterExpression: { razorpayPaymentId: { $type: "string" } },
    }),
  ]).then(() => undefined).catch((error) => {
    indexesReady = undefined;
    throw error;
  });
  return indexesReady;
}
