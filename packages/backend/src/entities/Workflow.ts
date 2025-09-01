import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  ManyToMany,
  JoinTable,
} from 'typeorm';

@Entity('workflows')
export class Workflow {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'boolean', default: false })
  active: boolean;

  @Column({ type: 'json' })
  nodes: any[];

  @Column({ type: 'json' })
  connections: any;

  @Column({ type: 'json', nullable: true })
  settings?: {
    executionOrder?: 'v0' | 'v1';
    saveManualExecutions?: boolean;
    callerPolicy?: 'workflowsFromSameOwner' | 'workflowsFromAList' | 'any';
    callerIds?: string;
    executionTimeout?: number;
    maxExecutionTimeout?: number;
  };

  @Column({ type: 'json', nullable: true })
  staticData?: any;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne('User', (user: any) => user.workflows, { onDelete: 'CASCADE' })
  user: any;

  @Column({ type: 'varchar', length: 36 })
  userId: string;

  @OneToMany('WorkflowExecution', (execution: any) => execution.workflow)
  executions: any[];

  @ManyToMany('Tag', (tag: any) => tag.workflows, { cascade: true })
  @JoinTable({
    name: 'workflow_tags',
    joinColumn: { name: 'workflowId', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'tagId', referencedColumnName: 'id' },
  })
  tags: any[];
}