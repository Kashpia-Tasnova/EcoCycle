import { Collection } from "mongodb";

import { getDB } from "../config/db.js";
import { Category } from "../types/category.types.js";

export const getCategoryCollection = (): Collection<Category> => {
  return getDB().collection<Category>("categories");
};