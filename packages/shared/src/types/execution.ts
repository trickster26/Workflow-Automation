import { INodeExecutionData } from './node';

export interface IWorkflowExecution {
  id: string;
  workflowId: string;
  mode: ExecutionMode;
  status: ExecutionStatus;
  startedAt: Date;
  stoppedAt?: Date;
  data?: IRunExecutionData;
  error?: IExecutionError;
  waitTill?: Date;
  userId: string;
}

export enum ExecutionMode {
  MANUAL = 'manual',
  TRIGGER = 'trigger',
  WEBHOOK = 'webhook',
  ERROR_TRIGGER = 'error-trigger',
  RETRY = 'retry'
}

export enum ExecutionStatus {
  RUNNING = 'running',
  SUCCESS = 'success',
  ERROR = 'error',
  CANCELED = 'canceled',
  WAITING = 'waiting',
  WARNING = 'warning'
}

export interface IRunExecutionData {
  startData?: IWorkflowStartData;
  resultData?: IRunNodeResponse;
  executionData?: IRunExecutionDataMetadata;
}

export interface IWorkflowStartData {
  destinationNode?: string;
  runNodeFilter?: string[];
}

export interface IRunNodeResponse {
  data?: ITaskDataConnections;
  error?: IExecutionError;
  lastNodeExecuted?: string;
}

export interface ITaskDataConnections {
  [key: string]: ITaskData[];
}

export interface ITaskData {
  data?: INodeExecutionData;
  error?: IExecutionError;
  executionTime?: number;
  source?: ITaskDataConnectionsSource[];
}

export interface ITaskDataConnectionsSource {
  previousNode: string;
  previousNodeOutput?: number;
  previousNodeRun?: number;
}

export interface IRunExecutionDataMetadata {
  startTime: Date;
  endTime?: Date;
  status: ExecutionStatus;
}

export interface IExecutionError {
  message: string;
  name: string;
  stack?: string;
  node?: {
    name: string;
    type: string;
  };
  context?: any;
  timestamp: Date;
}

