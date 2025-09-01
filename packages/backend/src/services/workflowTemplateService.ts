import { Repository, SelectQueryBuilder } from 'typeorm';
import { WorkflowTemplate, TemplateReview, TemplateInstallation, TemplateStatus, TemplateCategory } from '../entities/WorkflowTemplate.js';
import { Workflow } from '../entities/Workflow.js';
import { getAppDataSource } from '../config/data-source.js';
import { logger } from '../config/logger.js';

export interface TemplateSearchFilters {
  category?: TemplateCategory;
  subcategories?: string[];
  tags?: string[];
  pricing?: 'free' | 'premium' | 'all';
  difficulty?: string;
  rating?: number;
  isOfficial?: boolean;
  isFeatured?: boolean;
  search?: string;
  authorId?: number;
  sortBy?: 'popular' | 'recent' | 'rating' | 'downloads' | 'name';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface TemplateInstallOptions {
  customVariables?: Record<string, any>;
  workflowName?: string;
  makeActive?: boolean;
  installationNotes?: string;
}

export interface MarketplaceStats {
  totalTemplates: number;
  totalDownloads: number;
  totalAuthors: number;
  topCategories: Array<{
    category: string;
    count: number;
  }>;
  featuredTemplates: WorkflowTemplate[];
  recentTemplates: WorkflowTemplate[];
  popularTemplates: WorkflowTemplate[];
}

class WorkflowTemplateService {
  private templateRepository: Repository<WorkflowTemplate> | null = null;
  private reviewRepository: Repository<TemplateReview> | null = null;
  private installationRepository: Repository<TemplateInstallation> | null = null;
  private workflowRepository: Repository<Workflow> | null = null;

  private getTemplateRepository(): Repository<WorkflowTemplate> {
    if (!this.templateRepository) {
      this.templateRepository = getAppDataSource().getRepository(WorkflowTemplate);
    }
    return this.templateRepository;
  }

  private getReviewRepository(): Repository<TemplateReview> {
    if (!this.reviewRepository) {
      this.reviewRepository = getAppDataSource().getRepository(TemplateReview);
    }
    return this.reviewRepository;
  }

  private getInstallationRepository(): Repository<TemplateInstallation> {
    if (!this.installationRepository) {
      this.installationRepository = getAppDataSource().getRepository(TemplateInstallation);
    }
    return this.installationRepository;
  }

  private getWorkflowRepository(): Repository<Workflow> {
    if (!this.workflowRepository) {
      this.workflowRepository = getAppDataSource().getRepository(Workflow);
    }
    return this.workflowRepository;
  }

  private applySearchFilters(
    query: SelectQueryBuilder<WorkflowTemplate>, 
    filters: TemplateSearchFilters
  ): SelectQueryBuilder<WorkflowTemplate> {
    if (filters.category) {
      query.andWhere('template.category = :category', { category: filters.category });
    }

    if (filters.subcategories && filters.subcategories.length > 0) {
      query.andWhere('JSON_OVERLAPS(template.subcategories, :subcategories)', { 
        subcategories: JSON.stringify(filters.subcategories) 
      });
    }

    if (filters.tags && filters.tags.length > 0) {
      query.andWhere('JSON_OVERLAPS(template.tags, :tags)', { 
        tags: JSON.stringify(filters.tags) 
      });
    }

    if (filters.pricing && filters.pricing !== 'all') {
      if (filters.pricing === 'free') {
        query.andWhere('template.pricing = :pricing', { pricing: 'free' });
      } else {
        query.andWhere('template.pricing != :pricing', { pricing: 'free' });
      }
    }

    if (filters.difficulty) {
      query.andWhere('template.difficulty = :difficulty', { difficulty: filters.difficulty });
    }

    if (filters.rating) {
      query.andWhere('template.averageRating >= :rating', { rating: filters.rating });
    }

    if (filters.isOfficial !== undefined) {
      query.andWhere('template.isOfficial = :isOfficial', { isOfficial: filters.isOfficial });
    }

    if (filters.isFeatured !== undefined) {
      query.andWhere('template.isFeatured = :isFeatured', { isFeatured: filters.isFeatured });
    }

    if (filters.authorId) {
      query.andWhere('template.authorId = :authorId', { authorId: filters.authorId });
    }

    if (filters.search) {
      query.andWhere(
        '(template.name LIKE :search OR template.description LIKE :search OR template.keywords LIKE :search)',
        { search: `%${filters.search}%` }
      );
    }

    // Sorting
    switch (filters.sortBy) {
      case 'popular':
        query.orderBy('template.downloadCount', filters.sortOrder || 'desc');
        break;
      case 'recent':
        query.orderBy('template.createdAt', filters.sortOrder || 'desc');
        break;
      case 'rating':
        query.orderBy('template.averageRating', filters.sortOrder || 'desc');
        break;
      case 'downloads':
        query.orderBy('template.downloadCount', filters.sortOrder || 'desc');
        break;
      case 'name':
        query.orderBy('template.name', filters.sortOrder || 'asc');
        break;
      default:
        query.orderBy('template.isFeatured', 'desc')
             .addOrderBy('template.averageRating', 'desc')
             .addOrderBy('template.downloadCount', 'desc');
    }

    return query;
  }

  async createTemplate(authorId: number, data: Partial<WorkflowTemplate>): Promise<WorkflowTemplate> {
    try {
      const repo = this.getTemplateRepository();
      
      const template = repo.create({
        authorId,
        ...data,
        status: 'draft',
        downloadCount: 0,
        installCount: 0,
        likeCount: 0,
        viewCount: 0,
        forkCount: 0,
        averageRating: 0,
        ratingCount: 0
      });
      
      const savedTemplate = await repo.save(template);
      logger.info(`Workflow template created: ${savedTemplate.name} (ID: ${savedTemplate.id})`);
      
      return savedTemplate;
    } catch (error) {
      logger.error('Failed to create workflow template:', error);
      throw new Error('Failed to create workflow template');
    }
  }

  async getTemplate(id: number, userId?: number): Promise<WorkflowTemplate> {
    try {
      const repo = this.getTemplateRepository();
      const query = repo.createQueryBuilder('template')
        .leftJoinAndSelect('template.author', 'author')
        .where('template.id = :id', { id });

      // Only show public templates or templates owned by the user
      if (userId) {
        query.andWhere('(template.isPublic = true OR template.authorId = :userId)', { userId });
      } else {
        query.andWhere('template.isPublic = true AND template.status = :status', { status: 'published' });
      }

      const template = await query.getOne();
      
      if (!template) {
        throw new Error('Template not found');
      }

      // Increment view count
      await repo.increment({ id }, 'viewCount', 1);
      
      return template;
    } catch (error) {
      logger.error('Failed to get template:', error);
      throw error;
    }
  }

  async searchTemplates(filters: TemplateSearchFilters = {}): Promise<{
    templates: WorkflowTemplate[];
    total: number;
    hasMore: boolean;
  }> {
    try {
      const repo = this.getTemplateRepository();
      const query = repo.createQueryBuilder('template')
        .leftJoinAndSelect('template.author', 'author')
        .where('template.isPublic = true AND template.status = :status', { status: 'published' });

      this.applySearchFilters(query, filters);

      const total = await query.getCount();

      if (filters.limit) {
        query.limit(filters.limit);
      }

      if (filters.offset) {
        query.offset(filters.offset);
      }

      const templates = await query.getMany();

      return {
        templates,
        total,
        hasMore: filters.offset ? (filters.offset + templates.length) < total : templates.length < total
      };
    } catch (error) {
      logger.error('Failed to search templates:', error);
      throw new Error('Failed to search templates');
    }
  }

  async getUserTemplates(userId: number): Promise<WorkflowTemplate[]> {
    try {
      const repo = this.getTemplateRepository();
      return await repo.find({
        where: { authorId: userId },
        relations: ['author'],
        order: { updatedAt: 'DESC' }
      });
    } catch (error) {
      logger.error('Failed to get user templates:', error);
      throw new Error('Failed to get user templates');
    }
  }

  async updateTemplate(id: number, authorId: number, data: Partial<WorkflowTemplate>): Promise<WorkflowTemplate> {
    try {
      const repo = this.getTemplateRepository();
      const template = await repo.findOne({
        where: { id, authorId }
      });
      
      if (!template) {
        throw new Error('Template not found or access denied');
      }
      
      // Handle version updates
      if (data.version && data.version !== template.version) {
        const versionHistory = template.versionHistory || [];
        versionHistory.push({
          version: template.version,
          date: new Date(),
          changes: data.metadata?.changeLog || 'Version update',
          breaking: data.metadata?.breaking || false
        });
        data.versionHistory = versionHistory;
      }
      
      Object.assign(template, data);
      const updatedTemplate = await repo.save(template);
      
      logger.info(`Template updated: ${updatedTemplate.name} (ID: ${updatedTemplate.id})`);
      return updatedTemplate;
    } catch (error) {
      logger.error('Failed to update template:', error);
      throw error;
    }
  }

  async deleteTemplate(id: number, authorId: number): Promise<void> {
    try {
      const repo = this.getTemplateRepository();
      const template = await repo.findOne({
        where: { id, authorId }
      });
      
      if (!template) {
        throw new Error('Template not found or access denied');
      }
      
      await repo.remove(template);
      logger.info(`Template deleted: ${template.name} (ID: ${template.id})`);
    } catch (error) {
      logger.error('Failed to delete template:', error);
      throw error;
    }
  }

  async publishTemplate(id: number, authorId: number): Promise<WorkflowTemplate> {
    try {
      const repo = this.getTemplateRepository();
      const template = await repo.findOne({
        where: { id, authorId }
      });
      
      if (!template) {
        throw new Error('Template not found or access denied');
      }
      
      template.status = 'published';
      template.publishedAt = new Date();
      template.isPublic = true;
      
      const publishedTemplate = await repo.save(template);
      logger.info(`Template published: ${publishedTemplate.name} (ID: ${publishedTemplate.id})`);
      
      return publishedTemplate;
    } catch (error) {
      logger.error('Failed to publish template:', error);
      throw error;
    }
  }

  async installTemplate(
    templateId: number, 
    userId: number, 
    options: TemplateInstallOptions = {}
  ): Promise<{ workflow: Workflow; installation: TemplateInstallation }> {
    try {
      const template = await this.getTemplate(templateId);
      
      // Create workflow from template
      const workflowRepo = this.getWorkflowRepository();
      const workflow = workflowRepo.create({
        userId,
        name: options.workflowName || `${template.name} - ${new Date().toLocaleDateString()}`,
        description: `Installed from template: ${template.name}`,
        data: template.workflow as any,
        isActive: options.makeActive || false,
        metadata: {
          sourceTemplate: {
            id: template.id,
            name: template.name,
            version: template.version,
            installedAt: new Date()
          }
        }
      });

      const savedWorkflow = await workflowRepo.save(workflow);

      // Create installation record
      const installRepo = this.getInstallationRepository();
      const installation = installRepo.create({
        templateId,
        userId,
        templateVersion: template.version,
        workflowId: savedWorkflow.id.toString(),
        status: 'installed',
        customVariables: options.customVariables,
        isActive: options.makeActive || false,
        installationNotes: options.installationNotes
      });

      const savedInstallation = await installRepo.save(installation);

      // Update template stats
      const templateRepo = this.getTemplateRepository();
      await templateRepo.increment({ id: templateId }, 'downloadCount', 1);
      await templateRepo.increment({ id: templateId }, 'installCount', 1);

      logger.info(`Template installed: ${template.name} -> Workflow ${savedWorkflow.id}`);

      return {
        workflow: savedWorkflow,
        installation: savedInstallation
      };
    } catch (error) {
      logger.error('Failed to install template:', error);
      throw error;
    }
  }

  async getUserInstallations(userId: number): Promise<TemplateInstallation[]> {
    try {
      const repo = this.getInstallationRepository();
      return await repo.find({
        where: { userId },
        relations: ['template', 'template.author'],
        order: { createdAt: 'DESC' }
      });
    } catch (error) {
      logger.error('Failed to get user installations:', error);
      throw new Error('Failed to get user installations');
    }
  }

  async createReview(
    templateId: number, 
    userId: number, 
    data: Partial<TemplateReview>
  ): Promise<TemplateReview> {
    try {
      // Check if user has already reviewed
      const reviewRepo = this.getReviewRepository();
      const existingReview = await reviewRepo.findOne({
        where: { templateId, userId }
      });

      if (existingReview) {
        throw new Error('You have already reviewed this template');
      }

      const review = reviewRepo.create({
        templateId,
        userId,
        ...data
      });

      const savedReview = await reviewRepo.save(review);

      // Update template rating stats
      await this.updateTemplateRatingStats(templateId);

      logger.info(`Review created for template ${templateId} by user ${userId}`);
      return savedReview;
    } catch (error) {
      logger.error('Failed to create review:', error);
      throw error;
    }
  }

  async getTemplateReviews(templateId: number, limit = 10, offset = 0): Promise<{
    reviews: TemplateReview[];
    total: number;
  }> {
    try {
      const repo = this.getReviewRepository();
      const [reviews, total] = await repo.findAndCount({
        where: { templateId, isHidden: false },
        relations: ['user'],
        order: { createdAt: 'DESC' },
        take: limit,
        skip: offset
      });

      return { reviews, total };
    } catch (error) {
      logger.error('Failed to get template reviews:', error);
      throw new Error('Failed to get template reviews');
    }
  }

  private async updateTemplateRatingStats(templateId: number): Promise<void> {
    try {
      const reviewRepo = this.getReviewRepository();
      const templateRepo = this.getTemplateRepository();

      const stats = await reviewRepo
        .createQueryBuilder('review')
        .select([
          'AVG(review.rating) as avgRating',
          'COUNT(*) as totalReviews',
          'SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as rating1',
          'SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as rating2',
          'SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as rating3',
          'SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) as rating4',
          'SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) as rating5'
        ])
        .where('review.templateId = :templateId AND review.isHidden = false', { templateId })
        .getRawOne();

      await templateRepo.update(templateId, {
        averageRating: parseFloat(stats.avgRating) || 0,
        ratingCount: parseInt(stats.totalReviews) || 0,
        ratingDistribution: {
          1: parseInt(stats.rating1) || 0,
          2: parseInt(stats.rating2) || 0,
          3: parseInt(stats.rating3) || 0,
          4: parseInt(stats.rating4) || 0,
          5: parseInt(stats.rating5) || 0
        }
      });
    } catch (error) {
      logger.error('Failed to update template rating stats:', error);
    }
  }

  async getMarketplaceStats(): Promise<MarketplaceStats> {
    try {
      const repo = this.getTemplateRepository();

      // Get total counts
      const totalTemplates = await repo.count({ where: { status: 'published', isPublic: true } });
      const totalDownloads = await repo
        .createQueryBuilder('template')
        .select('SUM(template.downloadCount)', 'sum')
        .where('template.status = :status AND template.isPublic = true', { status: 'published' })
        .getRawOne()
        .then(result => parseInt(result.sum) || 0);

      const totalAuthors = await repo
        .createQueryBuilder('template')
        .select('COUNT(DISTINCT template.authorId)', 'count')
        .where('template.status = :status AND template.isPublic = true', { status: 'published' })
        .getRawOne()
        .then(result => parseInt(result.count) || 0);

      // Get top categories
      const topCategories = await repo
        .createQueryBuilder('template')
        .select('template.category', 'category')
        .addSelect('COUNT(*)', 'count')
        .where('template.status = :status AND template.isPublic = true', { status: 'published' })
        .groupBy('template.category')
        .orderBy('count', 'DESC')
        .limit(5)
        .getRawMany()
        .then(results => results.map(r => ({
          category: r.category,
          count: parseInt(r.count)
        })));

      // Get featured templates
      const featuredTemplates = await repo.find({
        where: { status: 'published', isPublic: true, isFeatured: true },
        relations: ['author'],
        order: { averageRating: 'DESC' },
        take: 6
      });

      // Get recent templates
      const recentTemplates = await repo.find({
        where: { status: 'published', isPublic: true },
        relations: ['author'],
        order: { publishedAt: 'DESC' },
        take: 6
      });

      // Get popular templates
      const popularTemplates = await repo.find({
        where: { status: 'published', isPublic: true },
        relations: ['author'],
        order: { downloadCount: 'DESC' },
        take: 6
      });

      return {
        totalTemplates,
        totalDownloads,
        totalAuthors,
        topCategories,
        featuredTemplates,
        recentTemplates,
        popularTemplates
      };
    } catch (error) {
      logger.error('Failed to get marketplace stats:', error);
      throw new Error('Failed to get marketplace statistics');
    }
  }

  async likeTemplate(templateId: number, userId: number): Promise<void> {
    try {
      const repo = this.getTemplateRepository();
      await repo.increment({ id: templateId }, 'likeCount', 1);
      
      // You might want to create a separate likes table to track individual likes
      logger.info(`Template ${templateId} liked by user ${userId}`);
    } catch (error) {
      logger.error('Failed to like template:', error);
      throw error;
    }
  }

  async forkTemplate(templateId: number, userId: number, newName?: string): Promise<WorkflowTemplate> {
    try {
      const originalTemplate = await this.getTemplate(templateId);
      
      const forkData: Partial<WorkflowTemplate> = {
        name: newName || `${originalTemplate.name} (Fork)`,
        description: originalTemplate.description,
        category: originalTemplate.category,
        tags: originalTemplate.tags,
        workflow: originalTemplate.workflow,
        variables: originalTemplate.variables,
        requiredIntegrations: originalTemplate.requiredIntegrations,
        difficulty: originalTemplate.difficulty,
        metadata: {
          ...originalTemplate.metadata,
          forkedFrom: {
            templateId: originalTemplate.id,
            templateName: originalTemplate.name,
            authorId: originalTemplate.authorId,
            forkedAt: new Date()
          }
        }
      };

      const fork = await this.createTemplate(userId, forkData);

      // Update fork count on original
      const repo = this.getTemplateRepository();
      await repo.increment({ id: templateId }, 'forkCount', 1);

      logger.info(`Template ${templateId} forked as ${fork.id} by user ${userId}`);
      return fork;
    } catch (error) {
      logger.error('Failed to fork template:', error);
      throw error;
    }
  }

  async getPopularTags(limit = 20): Promise<Array<{ tag: string; count: number }>> {
    try {
      const repo = this.getTemplateRepository();
      
      // This is a complex query - in production you might want to maintain a separate tags table
      const templates = await repo.find({
        where: { status: 'published', isPublic: true },
        select: ['tags']
      });

      const tagCounts: Record<string, number> = {};
      
      templates.forEach(template => {
        if (template.tags) {
          template.tags.forEach(tag => {
            tagCounts[tag] = (tagCounts[tag] || 0) + 1;
          });
        }
      });

      return Object.entries(tagCounts)
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit);
    } catch (error) {
      logger.error('Failed to get popular tags:', error);
      throw new Error('Failed to get popular tags');
    }
  }
}

export const workflowTemplateService = new WorkflowTemplateService();