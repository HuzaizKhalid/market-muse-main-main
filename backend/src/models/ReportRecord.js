import mongoose from 'mongoose';

const reportRecordSchema = new mongoose.Schema({
  portfolioId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Portfolio',
    required: true
  },
  type: {
    type: String,
    enum: ['weekly', 'monthly'],
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    trim: true
  },
  notes: {
    type: String,
    trim: true,
    default: ''
  },
  tags: [{
    type: String,
    trim: true
  }],
  period: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    }
  },
  metrics: {
    totalInvested: {
      type: Number,
      default: 0
    },
    totalValue: {
      type: Number,
      default: 0
    },
    gainLoss: {
      type: Number,
      default: 0
    },
    gainLossPercent: {
      type: Number,
      default: 0
    },
    transactions: {
      type: Number,
      default: 0
    }
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'published'
  },
  createdBy: {
    type: String,
    default: 'user'
  }
}, {
  timestamps: true
});

// Index for efficient queries
reportRecordSchema.index({ portfolioId: 1, type: 1, createdAt: -1 });
reportRecordSchema.index({ portfolioId: 1, 'period.startDate': -1 });

const ReportRecord = mongoose.model('ReportRecord', reportRecordSchema);

export default ReportRecord;