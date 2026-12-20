
import { Collection } from "mongodb";

import { getDB } from "../config/db.js";
import { WasteRequest } from "../types/waste-request.types.js";

export const getWasteRequestCollection =
  (): Collection<WasteRequest> => {
    return getDB().collection<WasteRequest>("wasteRequests");
  };
