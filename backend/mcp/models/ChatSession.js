import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
    tool: { type: String },
    data: { type: mongoose.Schema.Types.Mixed },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const ChatSessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, default: 'New chat' },
    messages: { type: [MessageSchema], default: [] }
  },
  { timestamps: true }
);

export const ChatSession =
  mongoose.models.ChatSession || mongoose.model('ChatSession', ChatSessionSchema);

