import { Client, Connection } from "@temporalio/client";

let client: Client | null = null;

/**
 * This client is how our web server sends tasks to and receives responses from
 * the Temporal worker (by sending them through the central Temporal server).
 *
 * The Temporal worker is responsible for executing the workflows and activities.
 */
export async function getTemporalClient(): Promise<Client> {
  if (client) {
    return client;
  }

  const connection = await Connection.connect({
    address: process.env.TEMPORAL_ADDRESS || "localhost:7233",
  });

  client = new Client({
    connection,
    namespace: process.env.TEMPORAL_NAMESPACE || "default",
  });

  return client;
}

export const TASK_QUEUE = "homata-tasks";
