import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from 'typeorm';

@Entity('white_label_settings')
export class WhiteLabelSettings {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  brandName: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  logoUrl?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  faviconUrl?: string;

  @Column({ type: 'varchar', length: 7, nullable: true })
  primaryColor?: string;

  @Column({ type: 'varchar', length: 7, nullable: true })
  secondaryColor?: string;

  @Column({ type: 'text', nullable: true })
  customCss?: string;

  @Column({ type: 'boolean', default: false })
  hideN8nBranding: boolean;

  @Column({ type: 'varchar', length: 255, nullable: true })
  customDomain?: string;

  @Column({ type: 'json', nullable: true })
  emailSettings?: {
    smtpHost: string;
    smtpPort: number;
    smtpUser: string;
    smtpPassword: string;
    smtpSecure: boolean;
    fromEmail: string;
    fromName: string;
  };

  @Column({ type: 'varchar', length: 255, nullable: true })
  supportEmail?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  supportUrl?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  termsOfServiceUrl?: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  privacyPolicyUrl?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToOne('User', (user: any) => user.whiteLabelSettings, { onDelete: 'CASCADE' })
  @JoinColumn()
  user: any;

  @Column({ type: 'varchar', length: 36 })
  userId: string;
}