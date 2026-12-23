import { resolve } from "node:path";

export type ServiceConfig = {
  serviceName: "catalog";
  port: number;
  databasePath: string;
};

function parsePort(raw: string | undefined, fallback: number): number {
  if (raw === undefined || raw.trim() === "") {
    return fallback;
  }
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid PORT value: ${raw}`);
  }
  return parsed;
}

export const defaultDatabasePath = resolve(
  import.meta.dir,
  "../data/catalog.sqlite",
);

export function loadConfig(
  env: Record<string, string | undefined> = Bun.env,
): ServiceConfig {
  const databasePath =
    env.DATABASE_PATH && env.DATABASE_PATH.trim() !== ""
      ? resolve(env.DATABASE_PATH)
      : defaultDatabasePath;

  return {
    serviceName: "catalog",
    port: parsePort(env.PORT, 3101),
    databasePath,
  };
}

export const config: ServiceConfig = loadConfig();
