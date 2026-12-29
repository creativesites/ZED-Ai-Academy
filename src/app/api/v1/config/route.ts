import { endpoint } from "@/server/endpoint";
import { getConfig } from "@/server/config";

export const GET = endpoint("getConfig", async ({ query }) => getConfig(query.channel));
