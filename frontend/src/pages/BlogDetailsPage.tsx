import { useSearchParams, Link } from "react-router-dom";
import { useQuery, useMutation, useAction } from "convex/react";
import { api } from "../../../backend/convex/_generated/api"; 
import { ArrowLeft, Calendar, Clock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Paywall } from "../components/Paywall"; 
import { toast } from "sonner";

export function BlogDetailsPage() {
  const [params] = useSearchParams();
  const slug = params.get("slug");
  
  const userId = "temp-user-123"; 

  const post = useQuery(
    api.blogs.getBlogBySlug,
    slug ? { slug, userId } : "skip"
  );

  const recordPurchase = useMutation(api.blogs.recordPurchase);
  const initiatePayment = useAction(api.payments.initiatePayment); 

  if (!slug) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-slate-500 gap-4">
        <p>No article selected.</p>
        <Link to="/">
          <Button variant="outline">Go back home</Button>
        </Link>
      </div>
    );
  }

  if (post === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-500 animate-pulse">
        Loading article...
      </div>
    );
  }

  if (post === null) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center text-slate-500 gap-4">
        <p>Article not found.</p>
        <Link to="/">
          <Button variant="outline">Go back home</Button>
        </Link>
      </div>
    );
  }

  const contentHtml = post.fullContentHtml ?? post.previewContentHtml ?? "";
  const isPaid = post.subscriptionMode !== "free";
  const isLocked = isPaid && !post.isPurchased;

  const handleUnlock = async (email: string, phone: string, network: string) => {
    // 1. THIS WILL TELL US IF THE CLICK IS EVEN REGISTERING
    alert(`Attempting payment for ${phone}`);
    console.log("Form submitted with:", { email, phone, network });

    try {
      toast.loading("Sending payment request to your phone...", { id: "payment" });
      
      const paymentResult = await initiatePayment({
        blogId: post._id,
        userId: userId,
        amount: post.price.amount,
        phoneNumber: phone,
      });

      console.log("IOTEC Response:", paymentResult);

      if (paymentResult && paymentResult.status === "Pending") {
        
        toast.info("Please check your phone and enter your PIN to approve the payment.", { 
          id: "payment", 
          duration: 8000 
        });

        setTimeout(async () => {
          await recordPurchase({
            blogId: post._id,
            userId: userId,
            amount: post.price.amount,
          });
          toast.success("Payment confirmed! You now have access.", { id: "payment" });
        }, 5000);

      } else {
        toast.error(`Payment Failed: ${paymentResult?.statusMessage || "Unknown error"}`, { id: "payment" });
      }

    } catch (error: any) {
      // 2. THIS WILL SHOW US THE EXACT ERROR IN THE CONSOLE
      console.error("PAYMENT ERROR OBJECT:", error);
      toast.error(error.message || "Payment failed. Please try again.", { id: "payment" });
    }
  };

  return (
    <div className="bg-white min-h-screen">
      <article className="max-w-3xl mx-auto px-6 py-16 md:py-24">
        <Link
          to="/"
          className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 mb-8 transition-colors"
        >
          <ArrowLeft className="mr-2 size-4" /> Back to Archive
        </Link>

        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500 uppercase tracking-wider mb-6">
          <span className="flex items-center gap-1.5">
            <User className="size-3.5" /> {post.author?.name ?? "Admin"}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar className="size-3.5" /> Recent
          </span>
          <span className="flex items-center gap-1.5">
            <Clock className="size-3.5" /> {post.readTime ?? "5 min read"}
          </span>
        </div>

        <h1 className="font-['Playfair_Display'] text-4xl md:text-5xl lg:text-6xl leading-[1.1] tracking-tight mb-8 text-slate-900">
          {post.title}
        </h1>

        {post.coverImageUrl && (
          <div className="w-full bg-white p-2.5 rounded-2xl shadow-sm border border-slate-200 mb-12">
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-100">
              <img
                src={post.coverImageUrl}
                alt={post.coverImageData?.alt ?? post.title}
                className="object-cover w-full h-full"
              />
              <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-white/70 via-white/30 to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-4 right-4 h-1.5 bg-white/90 rounded-full shadow-sm backdrop-blur-sm" />
            </div>
          </div>
        )}

        <div
          className="prose prose-lg prose-slate max-w-none text-slate-600 leading-relaxed space-y-6"
          dangerouslySetInnerHTML={{ __html: contentHtml }}
        />

        {isLocked && (
          <Paywall 
            price={post.price} 
            onUnlock={handleUnlock} 
          />
        )}
      </article>
    </div>
  );
}