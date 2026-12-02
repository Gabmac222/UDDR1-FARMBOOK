import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {FarmbookAd} from './video';
function Root() {
  return <Composition id="FarmbookAd" component={FarmbookAd} durationInFrames={840} fps={30} width={1080} height={1920} />;
}
registerRoot(Root);
