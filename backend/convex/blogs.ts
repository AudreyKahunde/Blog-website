import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import {
  blogCategoryValidator,
  blogStatusValidator,
  subscriptionModeValidator,
} from "./schema";

/* =========================================================
   PUBLIC QUERIES
   ========================================================= */

// Home page — list recent published blogs
export const getBlogs = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, { limit }) => {
    const take = limit ?? 6;

    const blogs = await ctx.db
      .query("blogs")
      .withIndex("by_status_updatedAt", (q) => q.eq("status", "published"))
      .order("desc")
      .take(take);

    const finalBlogs =
      blogs.length > 0
        ? blogs
        : await ctx.db.query("blogs").order("desc").take(take);

    return finalBlogs.map((b) => ({
      _id: b._id,
      slug: b.slug || "untitled",
      title: b.title || "Untitled Post",
      subtitle: b.subtitle || "",
      excerpt: b.excerpt || "",
      category: b.category || "Technology",
      readTime: b.readTime || "1 min read",
      coverImageUrl: b.coverImageUrl,
      coverImageData: b.coverImageData,
      subscriptionMode: b.subscriptionMode || "free",
      price: b.price || { amount: 0, currency: "UGX" },
      author: b.author || { id: "admin", name: "Admin", role: "Writer" },
      updatedAt: b.updatedAt || b._creationTime,
    }));
  },
});

// Alias so old code calling getRecentBlogs still works
export const getRecentBlogs = getBlogs;

// Blog Details page — fetch one blog by slug
export const getBlogBySlug = query({
  args: { slug: v.string(), userId: v.optional(v.string()) },
  handler: async (ctx, { slug, userId }) => {
    const blog = await ctx.db
      .query("blogs")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique();

    if (!blog) return null;

    const isFree =
      blog.subscriptionMode === "free" || !blog.subscriptionMode;

    if (isFree) {
      return { ...blog, isPurchased: true };
    }

    let purchased = false;
    if (userId) {
      const p = await ctx.db
        .query("purchases")
        .withIndex("by_user_and_blog", (q) =>
          q.eq("userId", userId).eq("blogId", blog._id)
        )
        .first();
      purchased = !!p;
    }

    return {
      ...blog,
      fullContentHtml: purchased ? blog.fullContentHtml : null,
      isPurchased: purchased,
    };
  },
});

// Alias for getPostById (in case BlogDetailsPage references it)
export const getPostById = query({
  args: { id: v.id("blogs"), userId: v.optional(v.string()) },
  handler: async (ctx, { id, userId }) => {
    const post = await ctx.db.get(id);
    if (!post) return null;

    const isFree =
      post.subscriptionMode === "free" || !post.subscriptionMode;
    if (isFree) return { ...post, isPurchased: true };

    let purchased = false;
    if (userId) {
      const p = await ctx.db
        .query("purchases")
        .withIndex("by_user_and_blog", (q) =>
          q.eq("userId", userId).eq("blogId", post._id)
        )
        .first();
      purchased = !!p;
    }

    return {
      ...post,
      fullContentHtml: purchased ? post.fullContentHtml : null,
      isPurchased: purchased,
    };
  },
});

// Image URL helper (used by ConvexImage)
export const getImageUrl = query({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, { storageId }) => {
    return await ctx.storage.getUrl(storageId);
  },
});

/* =========================================================
   ADMIN QUERIES & MUTATIONS
   ========================================================= */

export const getAllBlogs = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("blogs").order("desc").collect();
  },
});

export const createBlog = mutation({
  args: {
    title: v.string(),
    subtitle: v.string(),
    slug: v.string(),
    excerpt: v.string(),
    previewContentHtml: v.string(),
    fullContentHtml: v.string(),
    category: blogCategoryValidator,
    readTime: v.string(),
    wordCount: v.number(),
    status: blogStatusValidator,
    subscriptionMode: subscriptionModeValidator,
    price: v.object({ amount: v.number(), currency: v.string() }),
    coverImageUrl: v.optional(v.string()),
    coverImageData: v.optional(
      v.object({
        alt: v.string(),
        caption: v.string(),
      })
    ),
    author: v.optional(
      v.object({
        id: v.string(),
        name: v.string(),
        role: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("blogs", {
      ...args,
      updatedAt: Date.now(),
    });
  },
});

// Alias so editor code calling `create` still works
export const create = createBlog;

export const deleteBlog = mutation({
  args: { id: v.id("blogs") },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id);
  },
});

export const publishBlog = mutation({
  args: { id: v.id("blogs") },
  handler: async (ctx, { id }) => {
    await ctx.db.patch(id, { status: "published", updatedAt: Date.now() });
  },
});

export const generateUploadUrl = mutation(async (ctx) => {
  return await ctx.storage.generateUploadUrl();
});

// 7. Record a Purchase (Triggers when the paywall form is submitted)
export const recordPurchase = mutation({
  args: {
    blogId: v.id("blogs"),
    userId: v.string(),
    amount: v.number(),
  },
  handler: async (ctx, args) => {
    // Prevent duplicate purchases
    const existing = await ctx.db
      .query("purchases")
      .withIndex("by_user_and_blog", (q) => 
        q.eq("userId", args.userId).eq("blogId", args.blogId)
      )
      .first();
      
    if (existing) return;

    // Insert the purchase record so the user gets access
    await ctx.db.insert("purchases", {
      blogId: args.blogId,
      userId: args.userId,
      amount: args.amount,
      purchasedAt: Date.now(),
    });
  },
});

// 8. Restore Access (For returning readers who want to use their email)
export const restorePurchase = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    // In a real app, you would look up the user by email.
    // For now, this is a placeholder query.
    return null;
  },
});

