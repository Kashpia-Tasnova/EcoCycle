
import { Collection } from "mongodb";

import { getDB } from "../config/db.js";
import { PaymentRecord } from "../types/payment.types.js";

export const getPaymentCollection =
  (): Collection<PaymentRecord> => {
    return getDB().collection<PaymentRecord>("payments");
  };
