import mongoose from "mongoose";

const socialWorkspaceSchema = new mongoose.Schema(
  {
    workspaceKey: { type: String, unique: true, default: "default" },
    brand: { type: mongoose.Schema.Types.Mixed, default: null },
    audit: { type: mongoose.Schema.Types.Mixed, default: null },
    competitors: { type: [mongoose.Schema.Types.Mixed], default: [] },
    plan: { type: mongoose.Schema.Types.Mixed, default: null },
    posts: { type: [mongoose.Schema.Types.Mixed], default: [] },
    accounts: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true },
);

export const SocialWorkspace = mongoose.model(
  "SocialWorkspace",
  socialWorkspaceSchema,
);

export const getOrCreateWorkspace = async (workspaceKey = "default") => {
  let ws = await SocialWorkspace.findOne({ workspaceKey });
  if (!ws) {
    ws = await SocialWorkspace.create({ workspaceKey });
  }
  return ws;
};
