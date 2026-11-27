import * as z from "zod";

export const blogFormSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters").max(100),
  subtitle: z.string().min(10, "Subtitle is too short").max(250),
  slug: z.string().min(3, "Slug is required"),
  excerpt: z.string().min(20, "Excerpt must be at least 20 characters"),
  category: z.enum(["Architecture", "Technology", "Data Science", "Artificial Intelligence"]),
  subscriptionMode: z.enum(["free", "paid"]),
  priceAmount: z.number().min(0),
  coverImageAlt: z.string().min(5, "Alt text is required for accessibility"),
  contentHtml: z.string().min(50, "Article content is too short"),
});

export type BlogFormValues = z.infer<typeof blogFormSchema>;