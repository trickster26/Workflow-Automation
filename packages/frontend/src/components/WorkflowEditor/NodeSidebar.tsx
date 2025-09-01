import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, Layers, Zap, Globe, Database, Lock, Code, Phone, GripVertical, Clock, Mail, MessageSquare, FileText, AlertTriangle, BarChart3, Settings, Calendar, Filter, Slack, Sheet, Webhook, Send, FolderOpen, MonitorSpeaker, Camera, Video, MapPin, ShoppingCart, CreditCard, Users, Bell, Activity } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';

interface NodeType {
  id: string;
  name: string;
  type: string;
  description: string;
  icon: string;
  color: string;
  category: string;
}

const nodeTypes: NodeType[] = [
  // Core Nodes
  {
    id: 'http-request',
    name: 'HTTP Request',
    type: 'httpRequest',
    description: 'Make HTTP requests to APIs and websites',
    icon: 'globe',
    color: '#10B981',
    category: 'Core',
  },
  {
    id: 'set',
    name: 'Set',
    type: 'set',
    description: 'Set values to data fields',
    icon: 'layers',
    color: '#6366F1',
    category: 'Core',
  },
  {
    id: 'code',
    name: 'Code',
    type: 'code',
    description: 'Run custom JavaScript or Python code',
    icon: 'code',
    color: '#8B5CF6',
    category: 'Core',
  },
  {
    id: 'if',
    name: 'IF',
    type: 'if',
    description: 'Conditional logic for your workflows',
    icon: 'filter',
    color: '#EF4444',
    category: 'Core',
  },
  {
    id: 'delay',
    name: 'Delay',
    type: 'delay',
    description: 'Wait for a specified amount of time',
    icon: 'clock',
    color: '#F59E0B',
    category: 'Core',
  },

  // Triggers
  {
    id: 'webhook',
    name: 'Webhook',
    type: 'webhook',
    description: 'Wait for incoming HTTP requests',
    icon: 'webhook',
    color: '#F59E0B',
    category: 'Trigger',
  },
  {
    id: 'schedule-trigger',
    name: 'Schedule Trigger',
    type: 'scheduleTrigger',
    description: 'Trigger workflows on a schedule',
    icon: 'calendar',
    color: '#F97316',
    category: 'Trigger',
  },
  {
    id: 'manual-trigger',
    name: 'Manual Trigger',
    type: 'manualTrigger',
    description: 'Manually start workflow execution',
    icon: 'zap',
    color: '#10B981',
    category: 'Trigger',
  },

  // Database Nodes
  {
    id: 'mysql',
    name: 'MySQL',
    type: 'mysql',
    description: 'Execute queries against MySQL database',
    icon: 'database',
    color: '#06B6D4',
    category: 'Database',
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    type: 'postgresql',
    description: 'Execute queries against PostgreSQL database',
    icon: 'database',
    color: '#336791',
    category: 'Database',
  },
  {
    id: 'mongodb',
    name: 'MongoDB',
    type: 'mongodb',
    description: 'Perform operations on MongoDB collections',
    icon: 'database',
    color: '#4DB33D',
    category: 'Database',
  },
  {
    id: 'redis',
    name: 'Redis',
    type: 'redis',
    description: 'Cache and key-value operations with Redis',
    icon: 'database',
    color: '#DC382D',
    category: 'Database',
  },
  {
    id: 'sqlite',
    name: 'SQLite',
    type: 'sqlite',
    description: 'Local SQLite database operations',
    icon: 'database',
    color: '#003B57',
    category: 'Database',
  },

  // Communication Nodes
  {
    id: 'email',
    name: 'Email',
    type: 'email',
    description: 'Send and receive emails',
    icon: 'mail',
    color: '#DC2626',
    category: 'Communication',
  },
  {
    id: 'sms',
    name: 'SMS',
    type: 'sms',
    description: 'Send SMS messages via Twilio',
    icon: 'phone',
    color: '#8B5CF6',
    category: 'Communication',
  },
  {
    id: 'slack',
    name: 'Slack',
    type: 'slack',
    description: 'Send messages to Slack channels',
    icon: 'slack',
    color: '#4A154B',
    category: 'Communication',
  },
  {
    id: 'discord',
    name: 'Discord',
    type: 'discord',
    description: 'Send messages to Discord channels',
    icon: 'messageSquare',
    color: '#5865F2',
    category: 'Communication',
  },
  {
    id: 'teams',
    name: 'Microsoft Teams',
    type: 'teams',
    description: 'Send messages to Microsoft Teams',
    icon: 'messageSquare',
    color: '#6264A7',
    category: 'Communication',
  },

  // File Storage Nodes
  {
    id: 'aws-s3',
    name: 'AWS S3',
    type: 'awsS3',
    description: 'Upload and manage files in Amazon S3',
    icon: 'folderOpen',
    color: '#FF9900',
    category: 'Storage',
  },
  {
    id: 'google-drive',
    name: 'Google Drive',
    type: 'googleDrive',
    description: 'Manage files in Google Drive',
    icon: 'folderOpen',
    color: '#4285F4',
    category: 'Storage',
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    type: 'dropbox',
    description: 'Upload and sync files with Dropbox',
    icon: 'folderOpen',
    color: '#0061FF',
    category: 'Storage',
  },
  {
    id: 'onedrive',
    name: 'OneDrive',
    type: 'onedrive',
    description: 'Manage files in Microsoft OneDrive',
    icon: 'folderOpen',
    color: '#0078D4',
    category: 'Storage',
  },

  // Productivity Nodes
  {
    id: 'google-sheets',
    name: 'Google Sheets',
    type: 'googleSheets',
    description: 'Read and write data to Google Sheets',
    icon: 'sheet',
    color: '#34A853',
    category: 'Productivity',
  },
  {
    id: 'airtable',
    name: 'Airtable',
    type: 'airtable',
    description: 'Manage records in Airtable bases',
    icon: 'sheet',
    color: '#18BFFF',
    category: 'Productivity',
  },
  {
    id: 'notion',
    name: 'Notion',
    type: 'notion',
    description: 'Create and update Notion pages',
    icon: 'fileText',
    color: '#000000',
    category: 'Productivity',
  },
  {
    id: 'trello',
    name: 'Trello',
    type: 'trello',
    description: 'Manage Trello boards and cards',
    icon: 'layers',
    color: '#0079BF',
    category: 'Productivity',
  },

  // E-commerce Nodes
  {
    id: 'shopify',
    name: 'Shopify',
    type: 'shopify',
    description: 'Manage Shopify store products and orders',
    icon: 'shoppingCart',
    color: '#95BF47',
    category: 'E-commerce',
  },
  {
    id: 'woocommerce',
    name: 'WooCommerce',
    type: 'woocommerce',
    description: 'Integrate with WooCommerce stores',
    icon: 'shoppingCart',
    color: '#96588A',
    category: 'E-commerce',
  },
  {
    id: 'stripe',
    name: 'Stripe',
    type: 'stripe',
    description: 'Process payments with Stripe',
    icon: 'creditCard',
    color: '#635BFF',
    category: 'E-commerce',
  },
  {
    id: 'paypal',
    name: 'PayPal',
    type: 'paypal',
    description: 'Handle PayPal transactions',
    icon: 'creditCard',
    color: '#003087',
    category: 'E-commerce',
  },

  // Social Media Nodes
  {
    id: 'twitter',
    name: 'Twitter/X',
    type: 'twitter',
    description: 'Post tweets and manage Twitter content',
    icon: 'messageSquare',
    color: '#1DA1F2',
    category: 'Social Media',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    type: 'facebook',
    description: 'Manage Facebook pages and posts',
    icon: 'users',
    color: '#1877F2',
    category: 'Social Media',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    type: 'instagram',
    description: 'Post and manage Instagram content',
    icon: 'camera',
    color: '#E4405F',
    category: 'Social Media',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    type: 'youtube',
    description: 'Upload and manage YouTube videos',
    icon: 'video',
    color: '#FF0000',
    category: 'Social Media',
  },

  // Monitoring & Analytics Nodes
  {
    id: 'monitoring',
    name: 'Monitoring',
    type: 'monitoring',
    description: 'Monitor system metrics and alerts',
    icon: 'activity',
    color: '#10B981',
    category: 'Monitoring',
  },
  {
    id: 'analytics',
    name: 'Analytics',
    type: 'analytics',
    description: 'Track and analyze data metrics',
    icon: 'barChart3',
    color: '#8B5CF6',
    category: 'Monitoring',
  },
  {
    id: 'error-handler',
    name: 'Error Handler',
    type: 'errorHandler',
    description: 'Handle and log workflow errors',
    icon: 'alertTriangle',
    color: '#EF4444',
    category: 'Monitoring',
  },
  {
    id: 'logger',
    name: 'Logger',
    type: 'logger',
    description: 'Log workflow execution details',
    icon: 'fileText',
    color: '#6B7280',
    category: 'Monitoring',
  },

  // Utilities
  {
    id: 'json',
    name: 'JSON',
    type: 'json',
    description: 'Parse and manipulate JSON data',
    icon: 'code',
    color: '#F59E0B',
    category: 'Utilities',
  },
  {
    id: 'xml',
    name: 'XML',
    type: 'xml',
    description: 'Parse and manipulate XML data',
    icon: 'code',
    color: '#EF4444',
    category: 'Utilities',
  },
  {
    id: 'csv',
    name: 'CSV',
    type: 'csv',
    description: 'Read and write CSV files',
    icon: 'sheet',
    color: '#10B981',
    category: 'Utilities',
  },
  {
    id: 'crypto',
    name: 'Crypto',
    type: 'crypto',
    description: 'Encryption and hashing operations',
    icon: 'lock',
    color: '#8B5CF6',
    category: 'Utilities',
  },

  // AI & Machine Learning
  {
    id: 'openai',
    name: 'OpenAI',
    type: 'openai',
    description: 'Integrate with OpenAI GPT models',
    icon: 'zap',
    color: '#10A37F',
    category: 'AI',
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    type: 'anthropic',
    description: 'Integrate with Anthropic Claude',
    icon: 'zap',
    color: '#D97706',
    category: 'AI',
  },
  {
    id: 'huggingface',
    name: 'Hugging Face',
    type: 'huggingface',
    description: 'Access Hugging Face models',
    icon: 'zap',
    color: '#FF9D00',
    category: 'AI',
  },
];

const getIconComponent = (iconName: string) => {
  switch (iconName) {
    case 'globe':
      return <Globe className="h-4 w-4" />;
    case 'zap':
      return <Zap className="h-4 w-4" />;
    case 'layers':
      return <Layers className="h-4 w-4" />;
    case 'database':
      return <Database className="h-4 w-4" />;
    case 'lock':
      return <Lock className="h-4 w-4" />;
    case 'code':
      return <Code className="h-4 w-4" />;
    case 'phone':
      return <Phone className="h-4 w-4" />;
    case 'clock':
      return <Clock className="h-4 w-4" />;
    case 'mail':
      return <Mail className="h-4 w-4" />;
    case 'messageSquare':
      return <MessageSquare className="h-4 w-4" />;
    case 'fileText':
      return <FileText className="h-4 w-4" />;
    case 'alertTriangle':
      return <AlertTriangle className="h-4 w-4" />;
    case 'barChart3':
      return <BarChart3 className="h-4 w-4" />;
    case 'settings':
      return <Settings className="h-4 w-4" />;
    case 'calendar':
      return <Calendar className="h-4 w-4" />;
    case 'filter':
      return <Filter className="h-4 w-4" />;
    case 'slack':
      return <Slack className="h-4 w-4" />;
    case 'sheet':
      return <Sheet className="h-4 w-4" />;
    case 'webhook':
      return <Webhook className="h-4 w-4" />;
    case 'send':
      return <Send className="h-4 w-4" />;
    case 'folderOpen':
      return <FolderOpen className="h-4 w-4" />;
    case 'monitorSpeaker':
      return <MonitorSpeaker className="h-4 w-4" />;
    case 'camera':
      return <Camera className="h-4 w-4" />;
    case 'video':
      return <Video className="h-4 w-4" />;
    case 'mapPin':
      return <MapPin className="h-4 w-4" />;
    case 'shoppingCart':
      return <ShoppingCart className="h-4 w-4" />;
    case 'creditCard':
      return <CreditCard className="h-4 w-4" />;
    case 'users':
      return <Users className="h-4 w-4" />;
    case 'bell':
      return <Bell className="h-4 w-4" />;
    case 'activity':
      return <Activity className="h-4 w-4" />;
    default:
      return <Layers className="h-4 w-4" />;
  }
};

interface NodeSidebarProps {
  onAddNode: (nodeType: NodeType) => void;
  onClose: () => void;
}

export const NodeSidebar: React.FC<NodeSidebarProps> = ({ onAddNode, onClose }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = useMemo(() => {
    const cats = ['All', ...new Set(nodeTypes.map(node => node.category))];
    return cats;
  }, []);

  const getCategoryColor = (category: string) => {
    const colors = {
      'Trigger': 'bg-orange-100 text-orange-800 border-orange-200',
      'Core': 'bg-blue-100 text-blue-800 border-blue-200', 
      'Database': 'bg-cyan-100 text-cyan-800 border-cyan-200',
      'Communication': 'bg-purple-100 text-purple-800 border-purple-200',
      'Storage': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'Productivity': 'bg-green-100 text-green-800 border-green-200',
      'E-commerce': 'bg-indigo-100 text-indigo-800 border-indigo-200',
      'Social Media': 'bg-pink-100 text-pink-800 border-pink-200',
      'Monitoring': 'bg-red-100 text-red-800 border-red-200',
      'Utilities': 'bg-slate-100 text-slate-800 border-slate-200',
      'AI': 'bg-violet-100 text-violet-800 border-violet-200',
      'All': 'bg-gray-100 text-gray-800 border-gray-200'
    };
    return colors[category as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getNodeCategoryBackground = (category: string) => {
    const backgrounds = {
      'Trigger': 'bg-gradient-to-r from-orange-50 to-orange-100',
      'Core': 'bg-gradient-to-r from-blue-50 to-blue-100',
      'Database': 'bg-gradient-to-r from-cyan-50 to-cyan-100', 
      'Communication': 'bg-gradient-to-r from-purple-50 to-purple-100',
      'Storage': 'bg-gradient-to-r from-yellow-50 to-yellow-100',
      'Productivity': 'bg-gradient-to-r from-green-50 to-green-100',
      'E-commerce': 'bg-gradient-to-r from-indigo-50 to-indigo-100',
      'Social Media': 'bg-gradient-to-r from-pink-50 to-pink-100',
      'Monitoring': 'bg-gradient-to-r from-red-50 to-red-100',
      'Utilities': 'bg-gradient-to-r from-slate-50 to-slate-100',
      'AI': 'bg-gradient-to-r from-violet-50 to-violet-100'
    };
    return backgrounds[category as keyof typeof backgrounds] || 'bg-gray-50';
  };

  const filteredNodes = useMemo(() => {
    return nodeTypes.filter(node => {
      const matchesSearch = node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           node.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || node.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [searchTerm, selectedCategory]);

  const handleDragStart = (event: React.DragEvent, nodeType: NodeType) => {
    event.dataTransfer.setData('application/reactflow', JSON.stringify(nodeType));
    event.dataTransfer.effectAllowed = 'move';
    
    // Create a custom drag image
    
    // Create a mini version of the node for drag preview
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 180;
    canvas.height = 60;
    
    if (ctx) {
      // Draw drag preview
      ctx.fillStyle = nodeType.color;
      ctx.fillRect(0, 0, 180, 60);
      ctx.fillStyle = 'white';
      ctx.font = '14px Arial';
      ctx.fillText(nodeType.name, 10, 30);
      ctx.fillText(nodeType.category, 10, 45);
    }
    
    event.dataTransfer.setDragImage(canvas, 90, 30);
  };

  return (
    <div className="node-sidebar flex flex-col h-full custom-scrollbar overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Nodes</h2>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search nodes..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex flex-wrap gap-2">
          {categories.map((category) => (
            <motion.div key={category} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                variant={selectedCategory === category ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className={`${getCategoryColor(category)} border transition-all duration-200`}
              >
                {category}
              </Button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Nodes List */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence>
          {filteredNodes.map((nodeType, index) => (
            <motion.div
              key={nodeType.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ 
                duration: 0.2, 
                delay: index * 0.05,
                type: "spring",
                stiffness: 300,
                damping: 25
              }}
              whileHover={{ 
                scale: 1.02,
                transition: { duration: 0.2 }
              }}
              whileTap={{ scale: 0.98 }}
              className={`rounded-lg mx-2 mb-2 ${getNodeCategoryBackground(nodeType.category)} border border-transparent hover:border-gray-200 transition-all duration-200`}
            >
              <div 
                className="cursor-pointer flex items-center space-x-3 p-3"
                draggable
                onDragStart={(e) => handleDragStart(e, nodeType)}
                onClick={() => onAddNode(nodeType)}
              >
                <div className="flex items-center space-x-3 w-full">
                  <motion.div
                    className="flex items-center justify-center w-8 h-8 rounded-lg text-white flex-shrink-0"
                    style={{ backgroundColor: nodeType.color }}
                    whileHover={{ rotate: 360 }}
                    transition={{ duration: 0.5 }}
                  >
                    {getIconComponent(nodeType.icon)}
                  </motion.div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="font-medium text-sm text-gray-900 truncate">
                      {nodeType.name}
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full ${getCategoryColor(nodeType.category)}`}>
                      {nodeType.category}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 line-clamp-2 mt-1">
                    {nodeType.description}
                  </div>
                </div>
                
                {/* Drag handle */}
                <motion.div 
                  className="opacity-30 hover:opacity-60 transition-opacity cursor-grab active:cursor-grabbing"
                  whileHover={{ scale: 1.1 }}
                >
                  <GripVertical className="h-4 w-4 text-gray-400" />
                </motion.div>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {filteredNodes.length === 0 && (
          <motion.div 
            className="p-8 text-center text-gray-500"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ 
                type: "spring",
                stiffness: 300,
                delay: 0.3
              }}
            >
              <Layers className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            </motion.div>
            <p>No nodes found</p>
            <p className="text-sm mt-1">Try adjusting your search or filters</p>
          </motion.div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-200 bg-gray-50">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="text-center space-y-2"
        >
          <p className="text-xs text-gray-600 font-medium">
            🚀 Build Your Workflow
          </p>
          <p className="text-xs text-gray-500">
            <span className="inline-flex items-center gap-1">
              <GripVertical className="h-3 w-3" />
              Drag nodes onto canvas
            </span>
            <span className="mx-2">•</span>
            <span>Click to add quickly</span>
          </p>
        </motion.div>
      </div>
    </div>
  );
};