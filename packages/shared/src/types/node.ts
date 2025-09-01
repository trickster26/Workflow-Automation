export interface INodeType {
  description: INodeTypeDescription;
  execute(this: IExecuteFunctions, items: INodeExecutionData[]): Promise<INodeExecutionData[][]>;
}

export interface INodeTypeDescription {
  displayName: string;
  name: string;
  icon: string;
  group: string[];
  version: number | number[];
  subtitle?: string;
  description: string;
  defaults: {
    name: string;
    color?: string;
  };
  inputs: string[] | INodeInputConfiguration[];
  outputs: string[] | INodeOutputConfiguration[];
  credentials?: INodeCredentialDescription[];
  properties: INodeProperties[];
  requestDefaults?: {
    baseURL?: string;
    url?: string;
    headers?: Record<string, string>;
  };
  polling?: boolean;
  webhook?: {
    path: string;
    httpMethod?: 'DELETE' | 'GET' | 'HEAD' | 'PATCH' | 'POST' | 'PUT';
  };
}

export interface INodeProperties {
  displayName: string;
  name: string;
  type: NodePropertyTypes;
  default: any;
  description?: string;
  options?: INodePropertyOptions[];
  placeholder?: string;
  multipleValues?: boolean;
  multipleValueButtonText?: string;
  required?: boolean;
  displayOptions?: IDisplayOptions;
  routing?: INodePropertyRouting;
  extractValue?: INodePropertyValueExtractor;
}

export interface INodePropertyOptions {
  name: string;
  value: string | number | boolean;
  description?: string;
}

export interface IDisplayOptions {
  show?: { [key: string]: any[] };
  hide?: { [key: string]: any[] };
}

export type NodePropertyTypes =
  | 'boolean'
  | 'collection'
  | 'color'
  | 'dateTime'
  | 'fixedCollection'
  | 'hidden'
  | 'json'
  | 'multiOptions'
  | 'number'
  | 'options'
  | 'string'
  | 'notice'
  | 'resourceLocator'
  | 'curlImport'
  | 'resourceMapper';

export interface INodeInputConfiguration {
  type: string;
  displayName?: string;
  required?: boolean;
}

export interface INodeOutputConfiguration {
  type: string;
  displayName?: string;
}

export interface INodeCredentialDescription {
  name: string;
  required?: boolean;
  displayOptions?: IDisplayOptions;
  testedBy?: ICredentialTestRequest | string;
}

export interface ICredentialTestRequest {
  request: {
    baseURL: string;
    url: string;
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    headers?: Record<string, string>;
    auth?: {
      username: string;
      password: string;
    };
  };
  rules?: ICredentialTestRequestRule[];
}

export interface ICredentialTestRequestRule {
  type: 'responseSuccessBody' | 'responseErrorBody' | 'responseCode';
  properties: {
    key?: string;
    value?: string;
    message?: string;
  };
}

export interface INodePropertyRouting {
  operations?: INodePropertyRoutingOperation[];
  output?: INodePropertyRoutingOutput;
  request?: INodePropertyRoute;
  send?: INodePropertyRoutingSend;
}

export interface INodePropertyRoutingOperation {
  operation: string;
  resource?: string;
  routing?: {
    request?: INodePropertyRoute;
    send?: INodePropertyRoutingSend;
    output?: INodePropertyRoutingOutput;
  };
}

export interface INodePropertyRoute {
  method: string;
  url: string;
  headers?: Record<string, string>;
  qs?: Record<string, string>;
  body?: any;
  encoding?: string;
  timeout?: number;
  proxy?: string;
  ignoreHttpStatusErrors?: boolean;
}

export interface INodePropertyRoutingSend {
  type: 'body' | 'query';
  properties?: string[];
  property?: string;
  propertyInDotNotation?: boolean;
  value?: string;
}

export interface INodePropertyRoutingOutput {
  maxResults?: number | string;
  property?: string;
  propertyInDotNotation?: boolean;
}

export interface INodePropertyValueExtractor {
  type: 'regex';
  regex?: string;
}

export interface INodeExecutionData {
  data: {
    [key: string]: any;
  };
  json: {
    [key: string]: any;
  };
  binary?: {
    [key: string]: IBinaryData;
  };
  error?: NodeApiError;
  pairedItem?: {
    item: number;
  } | {
    item: number;
  }[];
}

export interface IBinaryData {
  data: string;
  mimeType: string;
  fileName?: string;
  directory?: string;
  fileExtension?: string;
  fileSize?: string;
  id?: string;
}

export interface IExecuteFunctions {
  getNodeParameter(parameterName: string, itemIndex?: number): any;
  getWorkflowStaticData(type: string): any;
  getCredentials(type: string): any;
  getInputData(inputIndex?: number, inputName?: string): INodeExecutionData[];
  getWorkflow(): IWorkflowMetadata;
  getNode(): INodeInfo;
  getMode(): string;
  getExecutionId(): string;
  getTimezone(): string;
  getRestApiUrl(): string;
  getInstanceBaseUrl(): string;
  getInstanceId(): string;
  helpers: {
    httpRequest(requestOptions: IHttpRequestOptions): Promise<any>;
    httpRequestWithAuthentication(
      credentialsType: string,
      requestOptions: IHttpRequestOptions,
      additionalCredentialOptions?: IAdditionalCredentialOptions
    ): Promise<any>;
  };
}

export interface IWorkflowMetadata {
  id?: string;
  name?: string;
  active?: boolean;
}

export interface IHttpRequestOptions {
  url: string;
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS';
  body?: any;
  headers?: Record<string, string>;
  qs?: Record<string, any>;
  timeout?: number;
  encoding?: string | null;
  json?: boolean;
  returnFullResponse?: boolean;
  ignoreHttpStatusErrors?: boolean;
  auth?: {
    username: string;
    password: string;
  };
}

export interface IAdditionalCredentialOptions {
  oauth2TokenData?: {
    accessToken?: string;
    refreshToken?: string;
  };
}

export interface INodeInfo {
  id: string;
  name: string;
  type: string;
}

export class NodeApiError extends Error {
  readonly httpCode: string;
  readonly errorMessage: string;
  readonly description: string;
  readonly context: any;

  constructor(
    node: INodeInfo,
    error: { message?: string; description?: string; context?: any },
    {
      message: _message,
      level: _level = 'info',
      functionality: _functionality = 'regular',
      httpCode = '500',
    }: {
      message?: string;
      level?: 'info' | 'warning' | 'error';
      functionality?: 'configuration-node' | 'regular';
      httpCode?: string;
    } = {}
  ) {
    const errorMessage = error.message || 'Unknown error';
    super(`${node.name}: ${errorMessage}`);
    this.name = this.constructor.name;
    this.httpCode = httpCode;
    this.errorMessage = errorMessage;
    this.description = error.description || '';
    this.context = error.context || {};
  }
}