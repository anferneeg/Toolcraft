import { ToolcraftApp } from "@/toolcraft/runtime/react";

import { appSchema } from "../app/app-schema";
import {
  handleHighwayPanelAction,
  HighwayToHeavenRenderer,
} from "../app/highway-renderer";

export function AppHome(): React.JSX.Element {
  return (
    <ToolcraftApp
      canvasContent={<HighwayToHeavenRenderer />}
      className="h-dvh min-h-dvh"
      onPanelAction={handleHighwayPanelAction}
      renderDefaultCanvasMedia={false}
      schema={appSchema}
    />
  );
}
