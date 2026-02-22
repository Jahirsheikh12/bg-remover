import { anyApi, cronJobs } from "convex/server";

const crons = cronJobs();

crons.interval(
  "purge-expired-assets",
  { minutes: 15 },
  anyApi.processing.purgeExpiredAssets,
  {}
);

export default crons;

