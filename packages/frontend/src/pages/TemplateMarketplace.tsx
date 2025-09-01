import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, Download, Star, Eye, Clock, Tag, User, Zap, TrendingUp, Heart, Share2, MessageSquare } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

interface TemplateTag {
  id: string;
  name: string;
  color: string;
}

interface TemplateAuthor {
  id: string;
  name: string;
  avatar?: string;
  verified: boolean;
}

interface Template {
  id: string;
  name: string;
  description: string;
  author: TemplateAuthor;
  category: string;
  tags: TemplateTag[];
  rating: number;
  downloads: number;
  views: number;
  likes: number;
  featured: boolean;
  free: boolean;
  price?: number;
  preview?: string;
  createdAt: string;
  updatedAt: string;
  complexity: 'beginner' | 'intermediate' | 'advanced';
  nodes: number;
  estimatedTime: string;
}

const categories = [
  'All',
  'Data Processing',
  'E-commerce',
  'Marketing',
  'Customer Support',
  'Social Media',
  'Finance',
  'HR & Recruiting',
  'Sales',
  'Productivity',
  'AI & ML',
  'Security'
];

const complexityColors = {
  beginner: 'bg-green-100 text-green-800 border-green-200',
  intermediate: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  advanced: 'bg-red-100 text-red-800 border-red-200'
};

const sampleTemplates: Template[] = [
  {
    id: '1',
    name: 'Automated Lead Scoring',
    description: 'Automatically score and qualify leads from multiple sources using AI-powered analysis.',
    author: { id: '1', name: 'WorkflowMaster', verified: true },
    category: 'Sales',
    tags: [
      { id: '1', name: 'CRM', color: '#3B82F6' },
      { id: '2', name: 'AI', color: '#8B5CF6' },
      { id: '3', name: 'Analytics', color: '#10B981' }
    ],
    rating: 4.8,
    downloads: 1243,
    views: 5621,
    likes: 234,
    featured: true,
    free: true,
    createdAt: '2024-01-15',
    updatedAt: '2024-01-20',
    complexity: 'intermediate',
    nodes: 12,
    estimatedTime: '2 hours'
  },
  {
    id: '2',
    name: 'E-commerce Order Processing',
    description: 'Complete order fulfillment pipeline with inventory management and customer notifications.',
    author: { id: '2', name: 'ShopifyExpert', verified: true },
    category: 'E-commerce',
    tags: [
      { id: '4', name: 'Shopify', color: '#95BF47' },
      { id: '5', name: 'Email', color: '#EF4444' },
      { id: '6', name: 'Inventory', color: '#F59E0B' }
    ],
    rating: 4.9,
    downloads: 2156,
    views: 8934,
    likes: 456,
    featured: true,
    free: false,
    price: 29,
    createdAt: '2024-01-10',
    updatedAt: '2024-01-18',
    complexity: 'advanced',
    nodes: 18,
    estimatedTime: '4 hours'
  },
  {
    id: '3',
    name: 'Social Media Content Scheduler',
    description: 'Schedule and publish content across multiple social media platforms automatically.',
    author: { id: '3', name: 'SocialGuru', verified: false },
    category: 'Social Media',
    tags: [
      { id: '7', name: 'Twitter', color: '#1DA1F2' },
      { id: '8', name: 'Facebook', color: '#1877F2' },
      { id: '9', name: 'Scheduler', color: '#8B5CF6' }
    ],
    rating: 4.6,
    downloads: 987,
    views: 3421,
    likes: 187,
    featured: false,
    free: true,
    createdAt: '2024-01-12',
    updatedAt: '2024-01-16',
    complexity: 'beginner',
    nodes: 8,
    estimatedTime: '1 hour'
  },
  {
    id: '4',
    name: 'Customer Support Ticket Automation',
    description: 'Automatically categorize, route, and respond to customer support tickets with AI.',
    author: { id: '4', name: 'ServicePro', verified: true },
    category: 'Customer Support',
    tags: [
      { id: '10', name: 'Zendesk', color: '#17494D' },
      { id: '11', name: 'AI', color: '#8B5CF6' },
      { id: '12', name: 'Classification', color: '#10B981' }
    ],
    rating: 4.7,
    downloads: 1567,
    views: 6782,
    likes: 298,
    featured: false,
    free: false,
    price: 19,
    createdAt: '2024-01-08',
    updatedAt: '2024-01-14',
    complexity: 'intermediate',
    nodes: 15,
    estimatedTime: '3 hours'
  },
  {
    id: '5',
    name: 'Financial Report Generator',
    description: 'Generate comprehensive financial reports from multiple data sources and send to stakeholders.',
    author: { id: '5', name: 'FinanceWiz', verified: true },
    category: 'Finance',
    tags: [
      { id: '13', name: 'Reports', color: '#6366F1' },
      { id: '14', name: 'Google Sheets', color: '#34A853' },
      { id: '15', name: 'PDF', color: '#EF4444' }
    ],
    rating: 4.9,
    downloads: 743,
    views: 2987,
    likes: 156,
    featured: true,
    free: true,
    createdAt: '2024-01-05',
    updatedAt: '2024-01-19',
    complexity: 'advanced',
    nodes: 22,
    estimatedTime: '5 hours'
  }
];

export const TemplateMarketplace: React.FC = () => {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<Template[]>(sampleTemplates);
  const [filteredTemplates, setFilteredTemplates] = useState<Template[]>(sampleTemplates);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'rating' | 'downloads'>('popular');
  const [showFeatured, setShowFeatured] = useState(false);
  const [showFreeOnly, setShowFreeOnly] = useState(false);
  const [selectedComplexity, setSelectedComplexity] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    let filtered = templates;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(template =>
        template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        template.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        template.tags.some(tag => tag.name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Apply category filter
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(template => template.category === selectedCategory);
    }

    // Apply featured filter
    if (showFeatured) {
      filtered = filtered.filter(template => template.featured);
    }

    // Apply free only filter
    if (showFreeOnly) {
      filtered = filtered.filter(template => template.free);
    }

    // Apply complexity filter
    if (selectedComplexity !== 'all') {
      filtered = filtered.filter(template => template.complexity === selectedComplexity);
    }

    // Apply sorting
    switch (sortBy) {
      case 'popular':
        filtered.sort((a, b) => b.downloads - a.downloads);
        break;
      case 'newest':
        filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'rating':
        filtered.sort((a, b) => b.rating - a.rating);
        break;
      case 'downloads':
        filtered.sort((a, b) => b.downloads - a.downloads);
        break;
    }

    setFilteredTemplates(filtered);
  }, [templates, searchTerm, selectedCategory, sortBy, showFeatured, showFreeOnly, selectedComplexity]);

  const handleUseTemplate = (templateId: string) => {
    // Navigate to workflow editor with template ID
    navigate(`/workflow/new?template=${templateId}`);
  };

  const handleLikeTemplate = (templateId: string) => {
    setTemplates(prev =>
      prev.map(template =>
        template.id === templateId
          ? { ...template, likes: template.likes + 1 }
          : template
      )
    );
  };

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'k';
    }
    return num.toString();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Template Marketplace</h1>
              <p className="text-gray-600 mt-2">Discover and use pre-built workflow templates</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">
                {filteredTemplates.length} templates
              </span>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <div className="flex flex-col md:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search templates..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Category Filter */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              >
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>

              {/* Sort */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              >
                <option value="popular">Most Popular</option>
                <option value="newest">Newest</option>
                <option value="rating">Highest Rated</option>
                <option value="downloads">Most Downloaded</option>
              </select>

              {/* Filters Toggle */}
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="flex items-center gap-2"
              >
                <Filter className="h-4 w-4" />
                Filters
              </Button>
            </div>

            {/* Advanced Filters */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-4 pt-4 border-t border-gray-200"
                >
                  <div className="flex flex-wrap gap-4">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={showFeatured}
                        onChange={(e) => setShowFeatured(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">Featured only</span>
                    </label>

                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={showFreeOnly}
                        onChange={(e) => setShowFreeOnly(e.target.checked)}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">Free only</span>
                    </label>

                    <select
                      value={selectedComplexity}
                      onChange={(e) => setSelectedComplexity(e.target.value)}
                      className="px-3 py-1 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="all">All Complexity</option>
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        {/* Templates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {filteredTemplates.map((template, index) => (
              <motion.div
                key={template.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-xl shadow-sm border border-gray-200 hover:shadow-lg transition-shadow overflow-hidden group"
              >
                {/* Template Header */}
                <div className="p-6 pb-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-lg text-gray-900 group-hover:text-blue-600 transition-colors">
                          {template.name}
                        </h3>
                        {template.featured && (
                          <span className="px-2 py-1 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs font-medium rounded-full">
                            Featured
                          </span>
                        )}
                      </div>
                      <p className="text-gray-600 text-sm line-clamp-2 mb-3">
                        {template.description}
                      </p>
                    </div>
                  </div>

                  {/* Author */}
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                      <User className="h-3 w-3 text-white" />
                    </div>
                    <span className="text-sm text-gray-700">{template.author.name}</span>
                    {template.author.verified && (
                      <span className="text-blue-500 text-xs">✓</span>
                    )}
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1 mb-4">
                    {template.tags.slice(0, 3).map(tag => (
                      <span
                        key={tag.id}
                        className="px-2 py-1 text-xs rounded-full border"
                        style={{
                          backgroundColor: tag.color + '20',
                          borderColor: tag.color + '40',
                          color: tag.color
                        }}
                      >
                        {tag.name}
                      </span>
                    ))}
                    {template.tags.length > 3 && (
                      <span className="px-2 py-1 text-xs bg-gray-100 text-gray-600 rounded-full border border-gray-200">
                        +{template.tags.length - 3}
                      </span>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1">
                        <Star className="h-3 w-3 text-yellow-400 fill-current" />
                        <span>{template.rating}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Download className="h-3 w-3" />
                        <span>{formatNumber(template.downloads)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Eye className="h-3 w-3" />
                        <span>{formatNumber(template.views)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 text-xs rounded-full border ${complexityColors[template.complexity]}`}>
                        {template.complexity}
                      </span>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                    <div className="flex items-center gap-3">
                      <span>{template.nodes} nodes</span>
                      <span>~{template.estimatedTime}</span>
                    </div>
                    {!template.free && (
                      <span className="font-medium text-green-600">${template.price}</span>
                    )}
                  </div>
                </div>

                {/* Template Actions */}
                <div className="px-6 pb-6">
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => handleUseTemplate(template.id)}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Use Template
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleLikeTemplate(template.id)}
                      className="flex items-center gap-1"
                    >
                      <Heart className="h-4 w-4" />
                      <span>{formatNumber(template.likes)}</span>
                    </Button>
                    <Button variant="outline" size="sm">
                      <Share2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Empty State */}
        {filteredTemplates.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12"
          >
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <Search className="h-8 w-8 text-gray-400" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No templates found</h3>
            <p className="text-gray-600 max-w-sm mx-auto">
              Try adjusting your search terms or filters to find what you're looking for.
            </p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('All');
                setShowFeatured(false);
                setShowFreeOnly(false);
                setSelectedComplexity('all');
              }}
            >
              Clear all filters
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
};