import React from 'react';
import {Composition} from 'remotion';
import {
  CharacterTest,
  CharacterTestProps,
} from './compositions/CharacterTest';
import {RoomTest} from './compositions/RoomTest';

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
      <Composition
        id="RoomTest"
        component={RoomTest}
        durationInFrames={180}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
