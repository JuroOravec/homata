# Designing native web server

Even with the advanced tools like Prisma, Temporal, etc,
desigining a *robust* web server is still a craftsmanship,
due to the sheer amount of things that can go wrong.

Instead of trying to shoehorn best practices into an ever-changing
language, what if we tried to design a language around these best practices?

## Flow

Web servers generally have event-driven flow where:

1. Event/response is received, starting a cascade of operations
2. The incoming event may have contained data that is validated/parsed
   into known format.
3. The cascade may send the data to downstream services (database, metrics, ...)
4. Downstream services may need the data in specific format, so the data
   needs to be mapped.

+----------------------------------+
| External system (event start)    |
| (REST, tRPC, Webhook, cron, ...) |
+----------------------------------+
               ||
              \||/
               \/
+----------------------------------+
| External system (event start)    |
| (REST, tRPC, Webhook, cron, ...) |
+----------------------------------+