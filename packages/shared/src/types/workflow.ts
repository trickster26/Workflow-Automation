export interface IWorkflow {
  id: string;
  name: string;
  description?: string;
  active: boolean;
  nodes: INode[];
  connections: IConnections;
  settings?: IWorkflowSettings;
  staticData?: any;
  tags?: ITag[];
  createdAt: Date;
  updatedAt: Date;
  userId: string;
}

export interface INode {
  id: string;
  name: string;
  type: string;
  typeVersion: number;
  position: [number, number];
  parameters: Record<string, any>;
  credentials?: Record<string, string>;
  disabled?: boolean;
  notes?: string;
  webhookId?: string;
}

export interface IConnections {
  [key: string]: {
    [key: string]: IConnection[][];
  };
}

export interface IConnection {
  node: string;
  type: string;
  index: number;
}

export interface IWorkflowSettings {
  executionOrder?: 'v0' | 'v1';
  saveManualExecutions?: boolean;
  callerPolicy?: 'workflowsFromSameOwner' | 'workflowsFromAList' | 'any';
  callerIds?: string;
  executionTimeout?: number;
  maxExecutionTimeout?: number;
}

export interface ITag {
  id: string;
  name: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}