import React from 'react';
import {AbsoluteFill} from 'remotion';
import {
  CharacterExpression,
  OldManCharacter,
} from '../components/OldManCharacter';

export interface CharacterTestProps {
  expression?: CharacterExpression;
  isTalking?: boolean;
  bounceTrigger?: number;
}

export const CharacterTest: React.FC<CharacterTestProps> = ({
  expression = 'happy',
  isTalking = false,
  bounceTrigger = 0,
}) => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#e8eaed',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <OldManCharacter
        expression={expression}
        isTalking={isTalking}
        bounceTrigger={bounceTrigger}
        scale={1.55}
      />
    </AbsoluteFill>
  );
};
