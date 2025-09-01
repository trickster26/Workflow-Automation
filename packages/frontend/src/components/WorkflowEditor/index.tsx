import React, { useCallback, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactFlow, {
  Node,
  addEdge,
  Connection,
  useNodesState,
  useEdgesState,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  Panel,
} from 'reactflow';
import 'reactflow/dist/style.css';

import { NodeSidebar } from './NodeSidebar';
import { NodeConfigModal } from './NodeConfigModal';
import { WorkflowNode } from './WorkflowNode';
import { WorkflowToolbar } from './WorkflowToolbar';
import { AnimatedEdge } from './AnimatedEdge';
import { useWorkflowStore } from '../../stores/workflow';

const nodeTypes = {
  workflowNode: WorkflowNode,
};

const edgeTypes = {
  animated: AnimatedEdge,
};

const initialNodes: Node[] = [
  {
    id: 'start',
    type: 'workflowNode',
    position: { x: 250, y: 100 },
    data: {
      name: 'Start',
      type: 'trigger',
      color: '#10B981',
      icon: 'play',
    },
  },
];

export const WorkflowEditor: React.FC = () => {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isNodeConfigModalOpen, setIsNodeConfigModalOpen] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const { workflow, saveWorkflow, isLoading } = useWorkflowStore();

  // Load workflow data into nodes and edges when workflow changes
  useEffect(() => {
    if (workflow?.nodes && workflow.nodes.length > 0) {
      const workflowNodes = workflow.nodes.map((node: any) => ({
        id: node.id,
        type: 'workflowNode',
        position: node.position || { x: Math.random() * 400 + 100, y: Math.random() * 400 + 100 },
        data: {
          name: node.name || node.type,
          type: node.type,
          color: getNodeColor(node.type),
          icon: getNodeIcon(node.type),
          parameters: node.parameters || {},
        },
      }));

      const workflowEdges = workflow.edges?.map((edge: any) => ({
        id: edge.id || `${edge.source}-${edge.target}`,
        source: edge.source,
        target: edge.target,
        type: 'animated',
        animated: true,
        style: { stroke: '#10B981' },
      })) || [];

      setNodes(workflowNodes);
      setEdges(workflowEdges);
    }
  }, [workflow, setNodes, setEdges]);

  // Helper functions for node styling
  const getNodeColor = (nodeType: string) => {
    const colorMap: { [key: string]: string } = {
      'trigger': '#10B981',
      'httpRequest': '#3B82F6',
      'email': '#EF4444',
      'database': '#8B5CF6',
      'condition': '#F59E0B',
      'delay': '#6B7280',
      'webhook': '#06B6D4',
    };
    return colorMap[nodeType] || '#6B7280';
  };

  const getNodeIcon = (nodeType: string) => {
    const iconMap: { [key: string]: string } = {
      'trigger': 'play',
      'httpRequest': 'globe',
      'email': 'mail',
      'database': 'database',
      'condition': 'branch',
      'delay': 'clock',
      'webhook': 'webhook',
    };
    return iconMap[nodeType] || 'box';
  };

  // Drag and drop functionality
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    setIsDragOver(true);
  }, []);

  const onDragLeave = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
  }, []);

  const onDrop = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);
    
    const reactFlowBounds = event.currentTarget.getBoundingClientRect();
    const nodeTypeData = event.dataTransfer.getData('application/reactflow');
    
    // Check if it's a valid node type
    if (!nodeTypeData) return;
    
    try {
      const nodeType = JSON.parse(nodeTypeData);
      
      // Calculate the position relative to the ReactFlow canvas
      const position = {
        x: event.clientX - reactFlowBounds.left - 100, // Offset to center the node
        y: event.clientY - reactFlowBounds.top - 50,
      };

      const newNode: Node = {
        id: `${nodeType.type}-${Date.now()}`,
        type: 'workflowNode',
        position,
        data: {
          name: nodeType.name,
          type: nodeType.type,
          color: nodeType.color || '#6B7280',
          icon: nodeType.icon,
          parameters: {},
        },
      };

      setNodes((nds) => nds.concat(newNode));

      // Show success feedback
      console.log(`Added ${nodeType.name} node to workflow`);
    } catch (error) {
      console.error('Failed to parse dropped node data:', error);
    }
  }, [setNodes]);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge({
      ...params,
      type: 'animated',
      animated: true,
      style: { stroke: '#10B981' },
    }, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((_event: React.MouseEvent, node: Node) => {
    setSelectedNode(node);
    setIsNodeConfigModalOpen(true);
  }, []);

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    setIsNodeConfigModalOpen(false);
  }, []);

  const addNode = useCallback(
    (nodeType: any) => {
      const newNode: Node = {
        id: `${nodeType.type}-${Date.now()}`,
        type: 'workflowNode',
        position: {
          x: Math.random() * 400 + 100,
          y: Math.random() * 400 + 100,
        },
        data: {
          name: nodeType.name,
          type: nodeType.type,
          color: nodeType.color || '#6B7280',
          icon: nodeType.icon,
          parameters: {},
        },
      };

      setNodes((nds) => nds.concat(newNode));
    },
    [setNodes]
  );

  const updateNodeData = useCallback(
    (nodeId: string, newData: any) => {
      setNodes((nds) =>
        nds.map((node) =>
          node.id === nodeId
            ? { ...node, data: { ...node.data, ...newData } }
            : node
        )
      );
    },
    [setNodes]
  );

  const deleteNode = useCallback(
    (nodeId: string) => {
      setNodes((nds) => nds.filter((node) => node.id !== nodeId));
      setEdges((eds) => eds.filter((edge) => edge.source !== nodeId && edge.target !== nodeId));
      if (selectedNode?.id === nodeId) {
        setSelectedNode(null);
        setIsNodeConfigModalOpen(false);
      }
    },
    [setNodes, setEdges, selectedNode]
  );

  const handleSave = useCallback(async () => {
    const workflowData = {
      name: workflow?.name || 'New Workflow',
      description: workflow?.description || 'A new workflow',
      nodes: nodes.map((node) => ({
        id: node.id,
        name: node.data.name,
        type: node.data.type,
        position: node.position,
        parameters: node.data.parameters || {},
      })),
      edges: edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
      })),
      // Keep n8n-style connections format for compatibility
      connections: edges.reduce((acc, edge) => {
        if (!acc[edge.source]) {
          acc[edge.source] = {};
        }
        if (!acc[edge.source].main) {
          acc[edge.source].main = [];
        }
        acc[edge.source].main.push([
          {
            node: edge.target,
            type: 'main',
            index: 0,
          },
        ]);
        return acc;
      }, {} as any),
      status: workflow?.status || 'draft',
    };

    await saveWorkflow(workflowData);
  }, [nodes, edges, saveWorkflow, workflow]);

  return (
    <div className="flex h-full relative overflow-hidden">
      {/* Node Sidebar with Animation */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ x: -320, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -320, opacity: 0 }}
            transition={{ 
              type: "spring", 
              stiffness: 300, 
              damping: 30,
              opacity: { duration: 0.2 }
            }}
            className="z-20"
          >
            <NodeSidebar
              onAddNode={addNode}
              onClose={() => setIsSidebarOpen(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Editor with Animation */}
      <motion.div 
        className="flex-1 relative"
        animate={{ 
          marginLeft: isSidebarOpen ? 0 : 0,
          scale: selectedNode ? 0.98 : 1,
        }}
        transition={{ 
          type: "spring", 
          stiffness: 300, 
          damping: 30 
        }}
      >
        <WorkflowToolbar
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onSave={handleSave}
          isSaving={isLoading}
          workflow={workflow}
        />

        <motion.div
          className="h-full"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onPaneClick={onPaneClick}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            nodesDraggable={true}
            nodesConnectable={true}
            elementsSelectable={true}
            fitView
            className={`transition-all duration-200 ${
              isDragOver 
                ? 'bg-blue-50 border-2 border-dashed border-blue-300' 
                : 'bg-gray-50'
            }`}
          >
            <Controls />
            <MiniMap />
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
            
            {/* Drop Zone Indicator */}
            {isDragOver && (
              <motion.div
                className="absolute inset-0 pointer-events-none flex items-center justify-center z-50"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <motion.div
                  className="bg-white/90 backdrop-blur-sm rounded-xl border-2 border-dashed border-blue-400 px-8 py-6 shadow-lg"
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  transition={{ 
                    type: "spring", 
                    stiffness: 300, 
                    damping: 25 
                  }}
                >
                  <div className="text-center">
                    <motion.div
                      animate={{ y: [0, -5, 0] }}
                      transition={{ duration: 1, repeat: Infinity }}
                      className="text-4xl mb-2"
                    >
                      🎯
                    </motion.div>
                    <div className="text-lg font-medium text-blue-600">Drop node here</div>
                    <div className="text-sm text-gray-500 mt-1">Release to add to workflow</div>
                  </div>
                </motion.div>
              </motion.div>
            )}
            
            <Panel position="top-left">
              <motion.div 
                className="bg-white rounded-lg shadow-lg p-3 text-sm text-gray-600 backdrop-blur-sm"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
                whileHover={{ scale: 1.05, boxShadow: "0 10px 25px rgba(0,0,0,0.2)" }}
              >
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="font-medium">
                    {nodes.length - 1} nodes, {edges.length} connections
                  </span>
                </div>
              </motion.div>
            </Panel>
          </ReactFlow>
        </motion.div>
      </motion.div>

      {/* Node Config Modal */}
      {selectedNode && (
        <NodeConfigModal
          isOpen={isNodeConfigModalOpen}
          node={selectedNode}
          onClose={() => setIsNodeConfigModalOpen(false)}
          onUpdateNode={updateNodeData}
          onDeleteNode={deleteNode}
        />
      )}
    </div>
  );
};