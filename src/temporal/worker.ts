import { Worker, NativeConnection } from "@temporalio/worker";

import { activities } from "./activities";
import { TASK_QUEUE } from "./client";

/**
 * This is the entry point for the Temporal worker.
 *
 * It creates a connection to the Temporal server and starts the worker.
 *
 * The worker is responsible for executing the workflows and activities.
 *
 * This worker runs in a separate process from the web server,
 * so it does NOT have access to any global state or request/response context.
 */
async function run() {
  const connection = await NativeConnection.connect({
    address: process.env.TEMPORAL_ADDRESS || "localhost:7233",
  });

  const worker = await Worker.create({
    connection,
    namespace: process.env.TEMPORAL_NAMESPACE || "default",
    taskQueue: TASK_QUEUE,
    workflowsPath: require.resolve("./workflows.ts"),
    activities,
  });

  console.log("Temporal worker started");
  await worker.run();
}

run().catch((err) => {
  console.error("Worker failed:", err);
  process.exit(1);
});
