import React from 'react';
import { EdgeProps, getBezierPath } from 'reactflow';
import { motion } from 'framer-motion';

export const AnimatedEdge: React.FC<EdgeProps> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
}) => {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <g>
      {/* Static path for the connection */}
      <path
        id={id}
        style={style}
        className="react-flow__edge-path"
        d={edgePath}
        markerEnd={markerEnd}
        fill="none"
        stroke="#b1b1b7"
        strokeWidth={2}
      />
      
      {/* Animated flowing particles */}
      <motion.circle
        r={3}
        fill="#10B981"
        animate={{
          offsetDistance: ['0%', '100%'],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'linear',
        }}
        style={{
          offsetPath: `path('${edgePath}')`,
          offsetRotate: 'auto',
        }}
      >
        <animateMotion
          dur="2s"
          repeatCount="indefinite"
          path={edgePath}
        />
      </motion.circle>
      
      {/* Secondary particle with delay */}
      <motion.circle
        r={2}
        fill="#3B82F6"
        animate={{
          offsetDistance: ['0%', '100%'],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'linear',
          delay: 1,
        }}
        style={{
          offsetPath: `path('${edgePath}')`,
          offsetRotate: 'auto',
        }}
      >
        <animateMotion
          dur="2s"
          repeatCount="indefinite"
          path={edgePath}
          begin="1s"
        />
      </motion.circle>

      {/* Connection label */}
      <motion.text
        x={(sourceX + targetX) / 2}
        y={(sourceY + targetY) / 2 - 10}
        textAnchor="middle"
        className="text-xs fill-gray-500 font-medium"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        data flow
      </motion.text>
    </g>
  );
};