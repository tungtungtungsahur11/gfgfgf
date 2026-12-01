import React from "react";
import { Composition, Still } from "remotion";
import { VIDEO } from "./config/design";
import { timeline } from "./lib/timeline";
import { DeutschlandVideo } from "./Video";

export const Root: React.FC = () => (
  <>
    <Composition
      id="Deutschland"
      component={DeutschlandVideo}
      durationInFrames={timeline.durationInFrames}
      fps={VIDEO.fps}
      width={VIDEO.width}
      height={VIDEO.height}
    />
    {/* Vorschaubild (Thumbnail / Cover) */}
    <Still id="Cover" component={DeutschlandVideo} width={VIDEO.width} height={VIDEO.height} />
  </>
);
