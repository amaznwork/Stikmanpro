import React from 'react';
import {Composition} from 'remotion';
import {
  CharacterTest,
  CharacterTestProps,
} from './compositions/CharacterTest';

const defaultCharacterTestProps: CharacterTestProps = {
  expression: 'happy',
  isTalking: false,
  bounceTrigger: 0,
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CharacterTest"
        component={CharacterTest}
        durationInFrames={180}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={defaultCharacterTestProps}
      />
    </>
  );
};
