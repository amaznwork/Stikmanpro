import React from 'react';
import {AbsoluteFill} from 'remotion';
import {LivingRoom3D} from '../components/LivingRoom3D';

export const RoomTest: React.FC = () => {
  return (
    <AbsoluteFill>
      <LivingRoom3D />
    </AbsoluteFill>
  );
};
