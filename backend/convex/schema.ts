import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const blogCategoryValidator = v.union(
  v.literal("Architecture"),
  v.literal("Technology"),
  v.literal("Data Science"),
  v.literal("Artificial Intelligence")
);

export const blogStatusValidator = v.union(
  v.literal("draft"),
  v.literal("published"),
  v.literal("archived")
);

export const subscriptionModeValidator = v.union(
  v.literal("free"),
  v.literal("paid")
);

export default defineSchema({
  blogs: defineTable({
    slug: v.string(),
    title: v.string(),
    subtitle: v.string(),
    excerpt: v.string(),
    previewContentHtml: v.string(),
    fullContentHtml: v.string(),
    category: blogCategoryValidator,
    readTime: v.string(),
    wordCount: v.number(),
    status: blogStatusValidator,
    subscriptionMode: subscriptionModeValidator,
    price: v.object({
      amount: v.number(),
      currency: v.string(),
    }),
    coverImageUrl: v.optional(v.string()),
    coverImageData: v.optional(v.object({
      alt: v.string(),
      caption: v.string(),
    })),
    author: v.optional(v.object({
      id: v.string(),
      name: v.string(),
      role: v.string(),
    })),
    updatedAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_status_updatedAt", ["status", "updatedAt"]),

  purchases: defineTable({
    blogId: v.id("blogs"),
    userId: v.string(),
    amount: v.number(),
    purchasedAt: v.number(),
  }).index("by_user_and_blog", ["userId", "blogId"]),
});