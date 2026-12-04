import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {FarmbookAd} from './video';
import {FarmbookFeatures} from './features';
import featureTimeline from './feature-timing.json';
function Root() {
  return <>
    <Composition id="FarmbookAd" component={FarmbookAd} durationInFrames={840} fps={30} width={1080} height={1920} />
    <Composition id="FarmbookFeaturesLandscape" component={FarmbookFeatures} durationInFrames={featureTimeline.frames} fps={24} width={1920} height={1080} />
    <Composition id="FarmbookFeaturesPortrait" component={FarmbookFeatures} durationInFrames={featureTimeline.frames} fps={24} width={1080} height={1920} />
  </>;
}
registerRoot(Root);
