import { app } from "./app";
import { config } from "./config";

if (import.meta.main) {
  app.listen(config.port);
  console.log(
    `${config.serviceName} service listening at http://localhost:${config.port}`,
  );
}

export default app;
