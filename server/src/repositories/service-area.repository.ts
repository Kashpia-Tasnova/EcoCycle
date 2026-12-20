import type { Collection } from "mongodb";

import { getDB } from "../config/db.js";
import type { ServiceArea } from "../types/service-area.types.js";

export const getServiceAreaCollection =
  (): Collection<ServiceArea> => {
    return getDB().collection<ServiceArea>("serviceAreas");
  };