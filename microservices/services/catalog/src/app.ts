import { basename } from "node:path";
import { Elysia, t } from "elysia";
import type { Database } from "bun:sqlite";
import { config } from "./config";
import { sqlite as defaultSqlite } from "./db/client";

const HealthOkSchema = t.Object({
  status: t.Literal("ok"),
  service: t.Literal("catalog"),
  database: t.Literal("ok"),
  databaseName: t.String(),
});

const HealthErrorSchema = t.Object({
  status: t.Literal("error"),
  service: t.Literal("catalog"),
  database: t.Literal("error"),
  databaseName: t.String(),
});

export function createApp(
  sqlite: Database = defaultSqlite,
  databaseName: string = basename(config.databasePath),
) {
  return new Elysia().get(
    "/health",
    ({ set }) => {
      try {
        sqlite.query("SELECT 1 AS ok").get();
        return {
          status: "ok" as const,
          service: config.serviceName,
          database: "ok" as const,
          databaseName,
        };
      } catch {
        set.status = 503;
        return {
          status: "error" as const,
          service: config.serviceName,
          database: "error" as const,
          databaseName,
        };
      }
    },
    {
      response: {
        200: HealthOkSchema,
        503: HealthErrorSchema,
      },
    },
  );
}

export const app = createApp();
