import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { motion } from 'framer-motion';
import { Play, Square, AlertCircle, CheckCircle, Clock } from 'lucide-react';

export interface WorkflowNodeData {
  name: string;
  type: string;
  color?: string;
  icon?: string;
  status?: 'idle' | 'running' | 'success' | 'error' | 'waiting';
  parameters?: Record<string, any>;
}

const getIcon = (icon?: string) => {
  switch (icon) {
    case 'play':
      return <Play className="h-4 w-4" />;
    case 'square':
      return <Square className="h-4 w-4" />;
    case 'alert':
      return <AlertCircle className="h-4 w-4" />;
    case 'check':
      return <CheckCircle className="h-4 w-4" />;
    case 'clock':
      return <Clock className="h-4 w-4" />;
    default:
      return <Square className="h-4 w-4" />;
  }
};

const getStatusColor = (status?: string) => {
  switch (status) {
    case 'running':
      return 'border-yellow-400 bg-yellow-50';
    case 'success':
      return 'border-green-400 bg-green-50';
    case 'error':
      return 'border-red-400 bg-red-50';
    case 'waiting':
      return 'border-blue-400 bg-blue-50';
    default:
      return 'border-gray-300 bg-white';
  }
};

const getStatusIndicator = (status?: string) => {
  switch (status) {
    case 'running':
      return <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />;
    case 'success':
      return <div className="w-2 h-2 bg-green-400 rounded-full" />;
    case 'error':
      return <div className="w-2 h-2 bg-red-400 rounded-full" />;
    case 'waiting':
      return <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />;
    default:
      return null;
  }
};

export const WorkflowNode: React.FC<NodeProps<WorkflowNodeData>> = memo(({ data, selected }) => {
  const statusColor = getStatusColor(data.status);
  const icon = getIcon(data.icon);
  const statusIndicator = getStatusIndicator(data.status);

  return (
    <motion.div 
      className={`
        relative min-w-[200px] rounded-lg border-2 p-4 shadow-md
        ${statusColor}
        ${selected ? 'ring-2 ring-blue-500 ring-opacity-50' : ''}
      `}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ 
        scale: 1.05, 
        boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
        transition: { duration: 0.2 }
      }}
      whileTap={{ scale: 0.95 }}
      transition={{
        type: "spring",
        stiffness: 300,
        damping: 20
      }}
    >
      {/* Input Handle */}
      {data.type !== 'trigger' && (
        <Handle
          type="target"
          position={Position.Left}
          className="w-3 h-3 bg-gray-300 border-2 border-white hover:bg-blue-400"
        />
      )}

      {/* Node Content */}
      <div className="flex items-center space-x-3">
        <motion.div 
          className="flex items-center justify-center w-8 h-8 rounded-lg text-white"
          style={{ backgroundColor: data.color || '#6B7280' }}
          whileHover={{ rotate: 360 }}
          transition={{ duration: 0.5 }}
        >
          {icon}
        </motion.div>
        
        <div className="flex-1">
          <div className="font-medium text-gray-900">{data.name}</div>
          <div className="text-xs text-gray-500 capitalize">{data.type}</div>
        </div>

        {/* Status Indicator */}
        {statusIndicator && (
          <div className="flex items-center justify-center">
            {statusIndicator}
          </div>
        )}
      </div>

      {/* Parameters Preview */}
      {data.parameters && Object.keys(data.parameters).length > 0 && (
        <motion.div 
          className="mt-2 pt-2 border-t border-gray-200"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          transition={{ delay: 0.2 }}
        >
          <div className="text-xs text-gray-500">
            {Object.keys(data.parameters).length} parameter{Object.keys(data.parameters).length !== 1 ? 's' : ''} set
          </div>
        </motion.div>
      )}

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 bg-gray-300 border-2 border-white hover:bg-blue-400"
      />

      {/* Execution Count Badge */}
      {data.status === 'success' && (
        <motion.div 
          className="absolute -top-2 -right-2 bg-green-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center"
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ 
            type: "spring",
            stiffness: 500,
            delay: 0.3
          }}
          whileHover={{ scale: 1.2 }}
        >
          1
        </motion.div>
      )}
    </motion.div>
  );
});