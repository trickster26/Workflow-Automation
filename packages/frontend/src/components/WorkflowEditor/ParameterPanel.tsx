import React, { useState, useEffect } from 'react';
import { Node } from 'reactflow';
import { X, Trash2, Settings } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { WorkflowNodeData } from './WorkflowNode';

interface ParameterPanelProps {
  node: Node<WorkflowNodeData>;
  onUpdateNode: (nodeId: string, data: Partial<WorkflowNodeData>) => void;
  onDeleteNode: (nodeId: string) => void;
  onClose: () => void;
}

interface NodeParameter {
  name: string;
  displayName: string;
  type: 'string' | 'number' | 'boolean' | 'options' | 'json';
  required?: boolean;
  default?: any;
  options?: Array<{ name: string; value: string }>;
  description?: string;
}

const getNodeParameters = (nodeType: string): NodeParameter[] => {
  switch (nodeType) {
    case 'httpRequest':
      return [
        {
          name: 'method',
          displayName: 'Method',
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
          description: 'The HTTP method to use',
        },
        {
          name: 'url',
          displayName: 'URL',
          type: 'string',
          required: true,
          description: 'The URL to make the request to',
        },
        {
          name: 'headers',
          displayName: 'Headers',
          type: 'json',
          description: 'Additional headers to send with the request',
        },
        {
          name: 'body',
          displayName: 'Body',
          type: 'json',
          description: 'Request body (for POST, PUT, PATCH)',
        },
      ];
    case 'webhook':
      return [
        {
          name: 'path',
          displayName: 'Path',
          type: 'string',
          required: true,
          description: 'The webhook path (e.g., /webhook/test)',
        },
        {
          name: 'method',
          displayName: 'HTTP Method',
          type: 'options',
          default: 'POST',
          options: [
            { name: 'GET', value: 'GET' },
            { name: 'POST', value: 'POST' },
            { name: 'PUT', value: 'PUT' },
            { name: 'DELETE', value: 'DELETE' },
          ],
          description: 'Which HTTP method to accept',
        },
      ];
    case 'set':
      return [
        {
          name: 'values',
          displayName: 'Values',
          type: 'json',
          required: true,
          description: 'Key-value pairs to set',
        },
      ];
    case 'code':
      return [
        {
          name: 'language',
          displayName: 'Language',
          type: 'options',
          default: 'javascript',
          options: [
            { name: 'JavaScript', value: 'javascript' },
            { name: 'Python', value: 'python' },
          ],
          description: 'Programming language to use',
        },
        {
          name: 'code',
          displayName: 'Code',
          type: 'string',
          required: true,
          description: 'The code to execute',
        },
      ];
    case 'if':
      return [
        {
          name: 'condition',
          displayName: 'Condition',
          type: 'string',
          required: true,
          description: 'The condition to evaluate (e.g., {{ $json.value > 10 }})',
        },
      ];
    case 'mysql':
      return [
        {
          name: 'operation',
          displayName: 'Operation',
          type: 'options',
          default: 'select',
          options: [
            { name: 'Select', value: 'select' },
            { name: 'Insert', value: 'insert' },
            { name: 'Update', value: 'update' },
            { name: 'Delete', value: 'delete' },
          ],
          description: 'Database operation to perform',
        },
        {
          name: 'query',
          displayName: 'Query',
          type: 'string',
          required: true,
          description: 'SQL query to execute',
        },
      ];
    case 'delay':
      return [
        {
          name: 'amount',
          displayName: 'Delay Amount',
          type: 'number',
          default: 5,
          required: true,
          description: 'How long to wait',
        },
        {
          name: 'unit',
          displayName: 'Time Unit',
          type: 'options',
          default: 'minutes',
          options: [
            { name: 'Seconds', value: 'seconds' },
            { name: 'Minutes', value: 'minutes' },
            { name: 'Hours', value: 'hours' },
            { name: 'Days', value: 'days' },
          ],
          required: true,
          description: 'Unit of time for the delay',
        },
      ];
    case 'email':
      return [
        {
          name: 'configId',
          displayName: 'Email Provider',
          type: 'options',
          default: 'auto',
          options: [
            { name: 'Auto (Round-Robin)', value: 'auto' },
            // Dynamic options will be loaded from user's email configs
          ],
          description: 'Select email provider or use automatic round-robin',
        },
        {
          name: 'to',
          displayName: 'To',
          type: 'string',
          required: true,
          description: 'Recipient email address(es), comma separated. Supports {{ $json.email }}',
        },
        {
          name: 'subject',
          displayName: 'Subject',
          type: 'string',
          required: true,
          description: 'Email subject line. Supports {{ $json.name }} variables',
        },
        {
          name: 'body',
          displayName: 'Body',
          type: 'string',
          required: true,
          description: 'Email body content (supports HTML and {{ $json.field }} variables)',
        },
        {
          name: 'template',
          displayName: 'Template',
          type: 'options',
          default: 'none',
          options: [
            { name: 'None (Custom)', value: 'none' },
            { name: 'Welcome Email', value: 'welcome' },
            { name: 'Notification', value: 'notification' },
            { name: 'Order Confirmation', value: 'order_confirmation' },
            { name: 'Daily Digest', value: 'daily_digest' },
          ],
          description: 'Pre-defined email template',
        },
        {
          name: 'priority',
          displayName: 'Priority',
          type: 'options',
          default: 'normal',
          options: [
            { name: 'High', value: 'high' },
            { name: 'Normal', value: 'normal' },
            { name: 'Low', value: 'low' },
          ],
          description: 'Email priority level',
        },
      ];
    case 'sms':
      return [
        {
          name: 'configId',
          displayName: 'SMS Provider',
          type: 'options',
          default: 'auto',
          options: [
            { name: 'Auto (Round-Robin)', value: 'auto' },
            // Dynamic options will be loaded from user's SMS configs
          ],
          description: 'Select SMS provider or use automatic round-robin',
        },
        {
          name: 'to',
          displayName: 'To',
          type: 'string',
          required: true,
          description: 'Phone number(s), comma separated. Supports {{ $json.phone }}',
        },
        {
          name: 'message',
          displayName: 'Message',
          type: 'string',
          required: true,
          description: 'SMS message content. Supports {{ $json.field }} variables',
        },
        {
          name: 'template',
          displayName: 'Template',
          type: 'options',
          default: 'none',
          options: [
            { name: 'None (Custom)', value: 'none' },
            { name: 'Welcome SMS', value: 'welcome' },
            { name: 'Notification', value: 'notification' },
            { name: 'OTP Code', value: 'otp' },
            { name: 'Order Update', value: 'order_update' },
          ],
          description: 'Pre-defined SMS template',
        },
      ];
    default:
      return [
        {
          name: 'notes',
          displayName: 'Notes',
          type: 'string',
          description: 'Optional notes about this node',
        },
      ];
  }
};

export const ParameterPanel: React.FC<ParameterPanelProps> = ({
  node,
  onUpdateNode,
  onDeleteNode,
  onClose,
}) => {
  const [nodeName, setNodeName] = useState(node.data.name);
  const [parameters, setParameters] = useState(node.data.parameters || {});
  const [activeTab, setActiveTab] = useState('parameters');

  const nodeParameters = getNodeParameters(node.data.type);

  useEffect(() => {
    setNodeName(node.data.name);
    setParameters(node.data.parameters || {});
  }, [node]);

  const handleParameterChange = (paramName: string, value: any) => {
    const newParameters = { ...parameters, [paramName]: value };
    setParameters(newParameters);
    onUpdateNode(node.id, { parameters: newParameters });
  };

  const handleNameChange = (newName: string) => {
    setNodeName(newName);
    onUpdateNode(node.id, { name: newName });
  };

  const renderParameterInput = (param: NodeParameter) => {
    const value = parameters[param.name] ?? param.default ?? '';

    switch (param.type) {
      case 'options':
        return (
          <Select
            value={value}
            onValueChange={(val) => handleParameterChange(param.name, val)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select an option" />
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
      case 'boolean':
        return (
          <Select
            value={value?.toString() || 'false'}
            onValueChange={(val) => handleParameterChange(param.name, val === 'true')}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true">True</SelectItem>
              <SelectItem value="false">False</SelectItem>
            </SelectContent>
          </Select>
        );
      case 'number':
        return (
          <Input
            type="number"
            value={value}
            onChange={(e) => handleParameterChange(param.name, parseFloat(e.target.value) || 0)}
          />
        );
      case 'json':
        return (
          <Textarea
            value={typeof value === 'string' ? value : JSON.stringify(value, null, 2)}
            onChange={(e) => {
              try {
                const parsed = JSON.parse(e.target.value);
                handleParameterChange(param.name, parsed);
              } catch {
                handleParameterChange(param.name, e.target.value);
              }
            }}
            placeholder="Enter JSON or use expressions like {{ $json.field }}"
            rows={4}
            className="font-mono text-sm"
          />
        );
      default:
        return param.name === 'code' ? (
          <Textarea
            value={value}
            onChange={(e) => handleParameterChange(param.name, e.target.value)}
            placeholder="Enter your code here"
            rows={10}
            className="font-mono text-sm"
          />
        ) : (
          <Input
            value={value}
            onChange={(e) => handleParameterChange(param.name, e.target.value)}
            placeholder={param.description}
          />
        );
    }
  };

  return (
    <div className="parameter-panel flex flex-col h-full custom-scrollbar overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <div className="flex items-center space-x-2">
          <Settings className="h-5 w-5 text-gray-600" />
          <h2 className="text-lg font-semibold text-gray-900">Node Settings</h2>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Node Info */}
      <div className="p-4 border-b border-gray-200">
        <div className="space-y-3">
          <div>
            <Label htmlFor="node-name">Node Name</Label>
            <Input
              id="node-name"
              value={nodeName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Enter node name"
            />
          </div>
          <div className="text-sm text-gray-500">
            Type: <span className="font-medium capitalize">{node.data.type}</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex">
          <button
            className={`px-4 py-2 text-sm font-medium border-b-2 ${
              activeTab === 'parameters'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('parameters')}
          >
            Parameters
          </button>
          <button
            className={`px-4 py-2 text-sm font-medium border-b-2 ${
              activeTab === 'settings'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('settings')}
          >
            Settings
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'parameters' && (
          <div className="p-4 space-y-6">
            {nodeParameters.length > 0 ? (
              nodeParameters.map((param) => (
                <Card key={param.name}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">{param.displayName}</CardTitle>
                      {param.required && (
                        <span className="text-xs text-red-500 font-medium">Required</span>
                      )}
                    </div>
                    {param.description && (
                      <CardDescription className="text-xs">
                        {param.description}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="pt-0">
                    {renderParameterInput(param)}
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Settings className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No parameters available</p>
                <p className="text-sm mt-1">This node type doesn't have configurable parameters</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="p-4 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Node Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  variant="destructive"
                  onClick={() => onDeleteNode(node.id)}
                  className="w-full"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Node
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Node Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div>
                  <span className="font-medium">ID:</span> {node.id}
                </div>
                <div>
                  <span className="font-medium">Type:</span> {node.data.type}
                </div>
                <div>
                  <span className="font-medium">Position:</span> ({node.position.x}, {node.position.y})
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};