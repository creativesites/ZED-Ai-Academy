"use client";

import { Render, type Data } from "@puckeditor/core";
import { SiteLiveProvider, tenantPuckConfig } from "@/lib/site-builder/puck-config";
import type { PuckPageData, SiteLiveContext } from "@/lib/site-builder/types";

export function PuckPageRenderer({
  data,
  liveContext,
}: {
  data: PuckPageData;
  liveContext: SiteLiveContext;
}) {
  return (
    <SiteLiveProvider value={liveContext}>
      <Render config={tenantPuckConfig} data={data as Data} />
    </SiteLiveProvider>
  );
}
