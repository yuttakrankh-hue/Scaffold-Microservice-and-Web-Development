import { asc } from "drizzle-orm";
import { db } from "./db/client";
import { resources } from "./db/schema";

export function listResources() {
  return db.select().from(resources).orderBy(asc(resources.code)).all();
}
