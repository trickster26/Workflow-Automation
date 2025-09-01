import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  BeforeInsert,
} from 'typeorm';
import { randomBytes } from 'crypto';

@Entity('api_keys')
export class ApiKey {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  key: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'datetime', nullable: true })
  lastUsedAt?: Date;

  @Column({ type: 'datetime', nullable: true })
  expiresAt?: Date;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne('User', (user: any) => user.apiKeys, { onDelete: 'CASCADE' })
  user: any;

  @Column({ type: 'varchar', length: 36 })
  userId: string;

  @BeforeInsert()
  generateKey() {
    if (!this.key) {
      this.key = `wap_${randomBytes(32).toString('hex')}`;
    }
  }

  toJSON() {
    const { key, ...result } = this;
    return {
      ...result,
      keyPreview: `${key.substring(0, 8)}...`,
    };
  }
}