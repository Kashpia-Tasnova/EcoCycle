
import type { Collection } from "mongodb";

import { getDB } from "../config/db.js";
import type { RecyclingCenter } from "../types/recycling-center.types.js";

export const getRecyclingCenterCollection =
  (): Collection<RecyclingCenter> => {
    return getDB().collection<RecyclingCenter>("recyclingCenters");
  };
