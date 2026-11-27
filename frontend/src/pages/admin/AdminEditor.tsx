import { createContext, useContext, useState, type TextareaHTMLAttributes } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useConvex } from "convex/react";
import { api } from "../../../../backend/convex/_generated/api";
import { Controller, FormProvider, useForm, useFormContext, useFormState } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { ArrowLeft, Image as ImageIcon, Save, Lock, Unlock, Loader2, AlertCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const Form = FormProvider;
const FormFieldContext = createContext<{ name: string } | null>(null);

function FormField({ name, ...props }: any) {
  return (
    <FormFieldContext.Provider value={{ name }}>
      <Controller name={name} {...props} />
    </FormFieldContext.Provider>
  );
}

function FormItem(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} />;
}

function FormLabel(props: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label {...props} />;
}

function FormControl({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

function FormMessage() {
  const field = useContext(FormFieldContext);
  const { control, getFieldState } = useFormContext();
  const { errors } = useFormState({ control, name: field?.name });
  const message = field ? getFieldState(field.name, {
    errors,
    isDirty: false,
    isLoading: false,
    isSubmitted: false,
    isSubmitSuccessful: false,
    isSubmitting: false,
    isValidating: false,
    isValid: false,
    disabled: false,
    submitCount: 0,
    dirtyFields: {},
    touchedFields: {},
    validatingFields: {},
    isReady: false
  }).error?.message : undefined;

  return message ? <p className="text-sm font-medium text-destructive">{String(message)}</p> : null;
}

function Textarea({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    />
  );
}

const formSchema = z.object({
  title: z.string().min(5, "Title must be at least 5 characters").max(100),
  subtitle: z.string().max(150).optional(),
  slug: z.string().min(3, "Slug is required"),
  excerpt: z.string().min(10, "Excerpt must be at least 10 characters"),
  content: z.string().min(50, "Content must be at least 50 characters"),
  category: z.enum(["Technology", "Architecture", "Data Science", "Artificial Intelligence"]),
  status: z.enum(["draft", "published"]),
  subscriptionMode: z.enum(["free", "paid"]),
  priceAmount: z.number().min(0),
  coverImageUrl: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function AdminEditor() {
  const navigate = useNavigate();
  const convex = useConvex();
  const createBlog = useMutation(api.blogs.createBlog);
  const generateUploadUrl = useMutation(api.blogs.generateUploadUrl);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      subtitle: "",
      slug: "",
      excerpt: "",
      content: "<p>Write your article here...</p>",
      category: "Technology",
      status: "published",
      subscriptionMode: "free",
      priceAmount: 5000,
      coverImageUrl: "",
    },
  });

  const subscriptionMode = form.watch("subscriptionMode");
  const currentImageUrl = form.watch("coverImageUrl");

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
    form.setValue("title", newTitle);
    const generatedSlug = newTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
    form.setValue("slug", generatedSlug, { shouldValidate: true });
  };

  const onSubmit = async (values: FormValues) => {
    console.log("🚀 SUBMIT CLICKED! Starting save process...");
    console.log("Form Data:", values);
    
    setIsSubmitting(true);
    setGlobalError(null);

    try {
      const wordCount = values.content.replace(/<[^>]+>/g, "").split(/\s+/).length;
      const readTime = `${Math.max(1, Math.ceil(wordCount / 200))} min read`;

      console.log("📡 Calling Convex createBlog mutation...");

      await createBlog({
        title: values.title,
        subtitle: values.subtitle || "",
        slug: values.slug,
        excerpt: values.excerpt,
        previewContentHtml: values.content.substring(0, 500) + "...",
        fullContentHtml: values.content,
        category: values.category,
        readTime,
        wordCount,
        status: values.status,
        subscriptionMode: values.subscriptionMode,
        price: {
          amount: values.subscriptionMode === "paid" ? values.priceAmount : 0,
          currency: "UGX",
        },
        coverImageUrl:
          values.coverImageUrl ||
          "https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&q=80&w=1000",
        coverImageData: {
          alt: values.title,
          caption: values.subtitle || "",
        },
        author: {
          id: "admin",
          name: "Kahunde Audrey",
          role: "Writer",
        },
      });

      console.log("✅ SAVED SUCCESSFULLY!");
      toast.success("Blog published successfully!");
      navigate("/admin");
    } catch (error: any) {
      console.error("❌ CONVEX ERROR:", error);
      const errorMsg = error?.message || "Failed to save blog to database.";
      setGlobalError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    console.log("📸 Image selected:", file.name);
    setUploading(true);
    setGlobalError(null);

    try {
      console.log("Getting upload URL...");
      const postUrl = await generateUploadUrl();
      
      console.log("Uploading file to Convex...");
      const result = await fetch(postUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      
      if (!result.ok) throw new Error("Failed to upload image to storage");
      
      const { storageId } = await result.json();
      console.log("File uploaded. Storage ID:", storageId);
      
      console.log("Fetching real URL from getImageUrl...");
      const realUrl = await convex.query(api.blogs.getImageUrl, { storageId });
      
      if (realUrl) {
        form.setValue("coverImageUrl", realUrl);
        toast.success("Image uploaded successfully!");
        console.log("✅ Image URL set:", realUrl);
      } else {
        throw new Error("Convex returned a null URL for the image.");
      }
    } catch (error: any) {
      console.error("❌ IMAGE UPLOAD ERROR:", error);
      toast.error(error.message || "Image upload failed");
      setGlobalError(error.message || "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleForceSubmit = () => {
    console.log("Manual button clicked. Triggering form submit...");
    form.handleSubmit(onSubmit)();
  };

  return (
    <div className="p-8 max-w-6xl mx-auto w-full">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <Button type="button" variant="outline" size="icon" onClick={() => navigate("/admin")}>
                <ArrowLeft className="size-4" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Create New Blog</h1>
                <p className="text-sm text-slate-500">Draft your next piece of content</p>
              </div>
            </div>
            
            <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700">
              {isSubmitting ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}
              {isSubmitting ? "Saving..." : "Save Blog"}
            </Button>
          </div>

          {globalError && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg flex items-start gap-3">
              <AlertCircle className="size-5 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Save Failed</p>
                <p className="text-sm">{globalError}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              
              <FormField control={form.control} name="title" render={({ field }: { field: any }) => (
                <FormItem>
                  <FormLabel className="text-base font-semibold">Blog Title</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Building Software That Outlives Us" {...field} onChange={handleTitleChange} className="text-lg py-6" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="subtitle" render={({ field }: { field: any }) => (
                <FormItem>
                  <FormLabel>Subtitle / Tagline</FormLabel>
                  <FormControl><Input placeholder="How deliberate constraints..." {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="excerpt" render={({ field }: { field: any }) => (
                <FormItem>
                  <FormLabel>Excerpt (For home page cards)</FormLabel>
                  <FormControl><Textarea placeholder="A short summary of the post..." className="min-h-[80px]" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />

              <FormField control={form.control} name="content" render={({ field }: { field: any }) => (
                <FormItem>
                  <FormLabel className="text-base font-semibold">Content (HTML supported)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="<p>Start writing your HTML content here...</p>" className="min-h-[500px] font-mono text-sm bg-slate-50" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-sm">Cover Image</CardTitle></CardHeader>
                <CardContent>
                  {currentImageUrl ? (
                    <div className="relative">
                      <img src={currentImageUrl} alt="Cover" className="w-full h-32 object-cover rounded-md border" />
                      <Button 
                        type="button" 
                        variant="destructive" 
                        size="sm" 
                        className="absolute top-2 right-2"
                        onClick={() => form.setValue("coverImageUrl", "")}
                      >
                        Remove
                      </Button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-slate-200 rounded-lg p-6 text-center hover:bg-slate-50 transition-colors cursor-pointer relative">
                      {uploading ? <Loader2 className="mx-auto size-8 text-blue-500 animate-spin mb-2" /> : <ImageIcon className="mx-auto size-8 text-slate-400 mb-2" />}
                      <p className="text-xs text-slate-500">{uploading ? "Uploading..." : "Click to upload"}</p>
                      <input type="file" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleImageUpload} accept="image/*" disabled={uploading} />
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-sm">Publishing Status</CardTitle></CardHeader>
                <CardContent>
                  <FormField control={form.control} name="status" render={({ field }: { field: any }) => (
                    <Tabs onValueChange={field.onChange} value={field.value} className="w-full">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="draft">Draft</TabsTrigger>
                        <TabsTrigger value="published">Publish</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  )} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-sm">Meta Data</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <FormField control={form.control} name="category" render={({ field }: { field: any }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Category</FormLabel>
                      <FormControl>
                        <select
                          {...field}
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        >
                          <option value="Technology">Technology</option>
                          <option value="Architecture">Architecture</option>
                          <option value="Data Science">Data Science</option>
                          <option value="Artificial Intelligence">Artificial Intelligence</option>
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  
                  <FormField control={form.control} name="slug" render={({ field }: { field: any }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Slug (URL)</FormLabel>
                      <FormControl><Input className="text-sm bg-slate-50 text-slate-500" {...field} readOnly /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3"><CardTitle className="text-sm">Access Control</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <FormField control={form.control} name="subscriptionMode" render={({ field }: { field: any }) => (
                    <Tabs onValueChange={field.onChange} value={field.value} className="w-full">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="free" className="gap-2 data-[state=active]:text-emerald-700"><Unlock className="size-3" /> Free</TabsTrigger>
                        <TabsTrigger value="paid" className="gap-2 data-[state=active]:text-orange-700"><Lock className="size-3" /> Paid</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  )} />
                  
                  {subscriptionMode === "paid" && (
                    <FormField control={form.control} name="priceAmount" render={({ field }: { field: any }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Price (UGX)</FormLabel>
                        <FormControl>
                          <Input type="number" className="text-sm" {...field} onChange={(e) => field.onChange(Number(e.target.value))} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  )}
                </CardContent>
              </Card>

              <Button 
                type="button" 
                onClick={handleForceSubmit} 
                disabled={isSubmitting || uploading} 
                className="w-full bg-slate-900 hover:bg-slate-800 text-white py-6 text-lg"
              >
                {isSubmitting ? <Loader2 className="mr-2 size-5 animate-spin" /> : <Save className="mr-2 size-5" />}
                {isSubmitting ? "Saving to Database..." : "Save & Publish Blog"}
              </Button>

            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}