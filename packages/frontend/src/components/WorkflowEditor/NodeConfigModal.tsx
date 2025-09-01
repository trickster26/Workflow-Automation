import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Node } from 'reactflow';
import { 
  X, 
  Trash2, 
  Settings, 
  Globe, 
  Database, 
  Mail, 
  Phone,
  Zap,
  Code,
  Save,
  RotateCcw,
  AlertCircle,
  Info
} from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { WorkflowNodeData } from './WorkflowNode';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';

interface NodeConfigModalProps {
  node: Node<WorkflowNodeData>;
  onUpdateNode: (nodeId: string, data: Partial<WorkflowNodeData>) => void;
  onDeleteNode: (nodeId: string) => void;
  onClose: () => void;
  isOpen: boolean;
}

interface NodeParameter {
  name: string;
  displayName: string;
  type: 'string' | 'number' | 'boolean' | 'options' | 'json' | 'textarea' | 'email' | 'url' | 'phone';
  required?: boolean;
  default?: any;
  options?: Array<{ name: string; value: string }>;
  description?: string;
  placeholder?: string;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
  };
}

const getNodeIcon = (nodeType: string) => {
  switch (nodeType) {
    case 'httpRequest': return <Globe className="w-5 h-5" />;
    case 'email': return <Mail className="w-5 h-5" />;
    case 'sms': return <Phone className="w-5 h-5" />;
    case 'mysql': return <Database className="w-5 h-5" />;
    case 'webhook': return <Zap className="w-5 h-5" />;
    case 'code': return <Code className="w-5 h-5" />;
    default: return <Settings className="w-5 h-5" />;
  }
};

const getNodeParameters = (nodeType: string): NodeParameter[] => {
  switch (nodeType) {
    case 'httpRequest':
      return [
        {
          name: 'method',
          displayName: 'HTTP Method',
          type: 'options',
          default: 'GET',
          options: [
            { name: 'GET', value: 'GET' },
            { name: 'POST', value: 'POST' },
            { name: 'PUT', value: 'PUT' },
            { name: 'DELETE', value: 'DELETE' },
            { name: 'PATCH', value: 'PATCH' },
          ],
          required: true,
          description: 'The HTTP method to use for the request',
        },
        {
          name: 'url',
          displayName: 'URL',
          type: 'url',
          required: true,
          placeholder: 'https://api.example.com/endpoint',
          description: 'The complete URL to send the request to',
        },
        {
          name: 'headers',
          displayName: 'Headers',
          type: 'json',
          default: '{"Content-Type": "application/json"}',
          description: 'HTTP headers to include with the request',
          placeholder: '{"Authorization": "Bearer token"}',
        },
        {
          name: 'body',
          displayName: 'Request Body',
          type: 'textarea',
          description: 'The request body (for POST, PUT, PATCH methods)',
          placeholder: 'JSON data or form data',
        },
        {
          name: 'timeout',
          displayName: 'Timeout (ms)',
          type: 'number',
          default: 30000,
          validation: { min: 1000, max: 300000 },
          description: 'Request timeout in milliseconds',
        }
      ];

    case 'email':
      return [
        {
          name: 'to',
          displayName: 'To Email',
          type: 'email',
          required: true,
          placeholder: 'recipient@example.com',
          description: 'Email address of the recipient',
        },
        {
          name: 'cc',
          displayName: 'CC',
          type: 'string',
          placeholder: 'cc@example.com',
          description: 'Carbon copy recipients (comma-separated)',
        },
        {
          name: 'bcc',
          displayName: 'BCC',
          type: 'string',
          placeholder: 'bcc@example.com',
          description: 'Blind carbon copy recipients (comma-separated)',
        },
        {
          name: 'subject',
          displayName: 'Subject',
          type: 'string',
          required: true,
          placeholder: 'Email subject line',
          description: 'The subject line of the email',
        },
        {
          name: 'message',
          displayName: 'Message',
          type: 'textarea',
          required: true,
          placeholder: 'Enter your email message here...',
          description: 'The main content of the email',
        },
        {
          name: 'html',
          displayName: 'HTML Content',
          type: 'textarea',
          placeholder: '<h1>HTML Email</h1><p>Rich content here</p>',
          description: 'HTML version of the email (optional)',
        }
      ];

    case 'sms':
      return [
        {
          name: 'to',
          displayName: 'Phone Number',
          type: 'phone',
          required: true,
          placeholder: '+1234567890',
          description: 'Recipient phone number (include country code)',
        },
        {
          name: 'message',
          displayName: 'Message',
          type: 'textarea',
          required: true,
          placeholder: 'Your SMS message here...',
          description: 'The SMS message content (160 chars recommended)',
          validation: { max: 1600 },
        },
        {
          name: 'from',
          displayName: 'From Number',
          type: 'phone',
          placeholder: '+1234567890',
          description: 'Sender phone number (optional)',
        }
      ];

    case 'mysql':
      return [
        {
          name: 'query',
          displayName: 'SQL Query',
          type: 'textarea',
          required: true,
          placeholder: 'SELECT * FROM users WHERE id = ?',
          description: 'The SQL query to execute',
        },
        {
          name: 'parameters',
          displayName: 'Parameters',
          type: 'json',
          placeholder: '[1, "john"]',
          description: 'Query parameters (array of values)',
        }
      ];

    case 'webhook':
      return [
        {
          name: 'path',
          displayName: 'Webhook Path',
          type: 'string',
          required: true,
          placeholder: '/webhook/my-trigger',
          description: 'The path where the webhook will be available',
        },
        {
          name: 'methods',
          displayName: 'HTTP Methods',
          type: 'options',
          default: 'POST',
          options: [
            { name: 'GET', value: 'GET' },
            { name: 'POST', value: 'POST' },
            { name: 'PUT', value: 'PUT' },
            { name: 'DELETE', value: 'DELETE' },
          ],
          description: 'Allowed HTTP methods for this webhook',
        }
      ];

    default:
      return [
        {
          name: 'name',
          displayName: 'Node Name',
          type: 'string',
          required: true,
          placeholder: 'Enter node name',
          description: 'A descriptive name for this node',
        }
      ];
  }
};

export const NodeConfigModal: React.FC<NodeConfigModalProps> = ({
  node,
  onUpdateNode,
  onDeleteNode,
  onClose,
  isOpen
}) => {
  // Early return if node or node data is not available
  if (!node || !node.data) {
    return null;
  }

  const [parameters, setParameters] = useState<Record<string, any>>({});
  const [nodeName, setNodeName] = useState(node.data?.name || '');
  const [activeTab, setActiveTab] = useState('config');
  const [hasChanges, setHasChanges] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const nodeParameters = getNodeParameters(node.data?.type || '');

  useEffect(() => {
    setParameters(node.data?.parameters || {});
    setNodeName(node.data?.name || '');
  }, [node]);

  const validateParameter = (param: NodeParameter, value: any): string | null => {
    if (param.required && (!value || value === '')) {
      return `${param.displayName} is required`;
    }

    if (param.type === 'email' && value && !/\S+@\S+\.\S+/.test(value)) {
      return 'Please enter a valid email address';
    }

    if (param.type === 'url' && value && !/^https?:\/\/.+/.test(value)) {
      return 'Please enter a valid URL starting with http:// or https://';
    }

    if (param.type === 'number' && value !== undefined) {
      const num = Number(value);
      if (isNaN(num)) return 'Please enter a valid number';
      if (param.validation?.min !== undefined && num < param.validation.min) {
        return `Value must be at least ${param.validation.min}`;
      }
      if (param.validation?.max !== undefined && num > param.validation.max) {
        return `Value must be at most ${param.validation.max}`;
      }
    }

    if (param.type === 'json' && value && value.trim()) {
      try {
        JSON.parse(value);
      } catch {
        return 'Please enter valid JSON';
      }
    }

    return null;
  };

  const handleParameterChange = (paramName: string, value: any) => {
    const newParameters = { ...parameters, [paramName]: value };
    setParameters(newParameters);
    setHasChanges(true);

    // Validate the parameter
    const param = nodeParameters.find(p => p.name === paramName);
    if (param) {
      const error = validateParameter(param, value);
      setErrors(prev => ({
        ...prev,
        [paramName]: error || ''
      }));
    }
  };

  const handleSave = () => {
    // Validate all required parameters
    const newErrors: Record<string, string> = {};
    let hasError = false;

    nodeParameters.forEach(param => {
      const error = validateParameter(param, parameters[param.name]);
      if (error) {
        newErrors[param.name] = error;
        hasError = true;
      }
    });

    setErrors(newErrors);

    if (!hasError) {
      onUpdateNode(node.id, {
        name: nodeName,
        parameters: parameters,
      });
      setHasChanges(false);
    }
  };

  const handleReset = () => {
    setParameters(node.data.parameters || {});
    setNodeName(node.data.name || '');
    setHasChanges(false);
    setErrors({});
  };

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this node? This action cannot be undone.')) {
      onDeleteNode(node.id);
      onClose();
    }
  };

  const renderParameterInput = (param: NodeParameter) => {
    const value = parameters[param.name] ?? param.default ?? '';
    const error = errors[param.name];

    switch (param.type) {
      case 'options':
        return (
          <Select
            value={value}
            onValueChange={(newValue) => handleParameterChange(param.name, newValue)}
          >
            <SelectTrigger className={error ? 'border-red-500' : ''}>
              <SelectValue placeholder={`Select ${param.displayName}`} />
            </SelectTrigger>
            <SelectContent>
              {param.options?.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'textarea':
        return (
          <Textarea
            value={value}
            onChange={(e) => handleParameterChange(param.name, e.target.value)}
            placeholder={param.placeholder}
            className={`min-h-[100px] ${error ? 'border-red-500' : ''}`}
            rows={4}
          />
        );

      case 'json':
        return (
          <Textarea
            value={value}
            onChange={(e) => handleParameterChange(param.name, e.target.value)}
            placeholder={param.placeholder}
            className={`font-mono text-sm min-h-[120px] ${error ? 'border-red-500' : ''}`}
            rows={6}
          />
        );

      case 'boolean':
        return (
          <Select
            value={value ? 'true' : 'false'}
            onValueChange={(newValue) => handleParameterChange(param.name, newValue === 'true')}
          >
            <SelectTrigger className={error ? 'border-red-500' : ''}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true">Yes</SelectItem>
              <SelectItem value="false">No</SelectItem>
            </SelectContent>
          </Select>
        );

      default:
        return (
          <Input
            type={param.type === 'number' ? 'number' : param.type === 'email' ? 'email' : 'text'}
            value={value}
            onChange={(e) => handleParameterChange(param.name, e.target.value)}
            placeholder={param.placeholder}
            className={error ? 'border-red-500' : ''}
            min={param.validation?.min}
            max={param.validation?.max}
          />
        );
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed inset-4 md:inset-8 lg:inset-16 bg-white rounded-lg shadow-2xl z-50 flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b bg-gray-50">
              <div className="flex items-center space-x-3">
                <div 
                  className="p-2 rounded-lg"
                  style={{ backgroundColor: (node.data?.color || '#666') + '20', color: node.data?.color || '#666' }}
                >
                  {getNodeIcon(node.data?.type || '')}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">Configure Node</h2>
                  <p className="text-sm text-gray-500">{node.data?.type || 'Unknown'} • ID: {node.id}</p>
                </div>
                {hasChanges && (
                  <div className="flex items-center space-x-1 text-amber-600 text-sm">
                    <AlertCircle className="w-4 h-4" />
                    <span>Unsaved changes</span>
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-hidden">
              <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
                <TabsList className="grid w-full grid-cols-3 mx-6 mt-4">
                  <TabsTrigger value="config">Configuration</TabsTrigger>
                  <TabsTrigger value="advanced">Advanced</TabsTrigger>
                  <TabsTrigger value="info">Info</TabsTrigger>
                </TabsList>

                <div className="flex-1 overflow-y-auto p-6">
                  <TabsContent value="config" className="space-y-6 mt-0">
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center space-x-2">
                          <Settings className="w-5 h-5" />
                          <span>Basic Settings</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <Label htmlFor="nodeName">Node Name</Label>
                          <Input
                            id="nodeName"
                            value={nodeName}
                            onChange={(e) => {
                              setNodeName(e.target.value);
                              setHasChanges(true);
                            }}
                            placeholder="Enter a descriptive name"
                            className="mt-1"
                          />
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Parameters</CardTitle>
                        <CardDescription>
                          Configure the specific settings for this {node.data?.type || 'node'} node
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {nodeParameters.map((param) => (
                          <motion.div
                            key={param.name}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-2"
                          >
                            <Label className="flex items-center space-x-2">
                              <span>{param.displayName}</span>
                              {param.required && <span className="text-red-500">*</span>}
                              {param.description && (
                                <div className="group relative">
                                  <Info className="w-4 h-4 text-gray-400 cursor-help" />
                                  <div className="absolute left-6 top-0 hidden group-hover:block bg-gray-900 text-white text-xs rounded p-2 whitespace-nowrap z-10">
                                    {param.description}
                                  </div>
                                </div>
                              )}
                            </Label>
                            {renderParameterInput(param)}
                            {errors[param.name] && (
                              <motion.p
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className="text-sm text-red-600 flex items-center space-x-1"
                              >
                                <AlertCircle className="w-3 h-3" />
                                <span>{errors[param.name]}</span>
                              </motion.p>
                            )}
                          </motion.div>
                        ))}
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="advanced" className="mt-0">
                    <Card>
                      <CardHeader>
                        <CardTitle>Advanced Settings</CardTitle>
                        <CardDescription>
                          Advanced configuration options for this node
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <Label>Retry on Failure</Label>
                          <Select defaultValue="3">
                            <SelectTrigger className="mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="0">No retries</SelectItem>
                              <SelectItem value="1">1 retry</SelectItem>
                              <SelectItem value="3">3 retries</SelectItem>
                              <SelectItem value="5">5 retries</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Execution Timeout (seconds)</Label>
                          <Input type="number" defaultValue="30" className="mt-1" />
                        </div>
                        <div>
                          <Label>Continue on Fail</Label>
                          <Select defaultValue="false">
                            <SelectTrigger className="mt-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="false">Stop on error</SelectItem>
                              <SelectItem value="true">Continue on error</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>

                  <TabsContent value="info" className="mt-0">
                    <Card>
                      <CardHeader>
                        <CardTitle>Node Information</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Node Type</Label>
                            <p className="text-sm text-gray-600 mt-1">{node.data?.type || 'Unknown'}</p>
                          </div>
                          <div>
                            <Label>Node ID</Label>
                            <p className="text-sm text-gray-600 mt-1 font-mono">{node.id}</p>
                          </div>
                          <div>
                            <Label>Position</Label>
                            <p className="text-sm text-gray-600 mt-1">
                              X: {Math.round(node.position.x)}, Y: {Math.round(node.position.y)}
                            </p>
                          </div>
                          <div>
                            <Label>Parameters Count</Label>
                            <p className="text-sm text-gray-600 mt-1">
                              {Object.keys(parameters).length} configured
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </TabsContent>
                </div>
              </Tabs>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between p-6 border-t bg-gray-50">
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                className="flex items-center space-x-2"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete Node</span>
              </Button>

              <div className="flex items-center space-x-3">
                {hasChanges && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleReset}
                    className="flex items-center space-x-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset</span>
                  </Button>
                )}
                <Button
                  onClick={handleSave}
                  disabled={Object.values(errors).some(error => error)}
                  className="flex items-center space-x-2"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Changes</span>
                </Button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};