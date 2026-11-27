import { useState } from "react";
import { Plus, Search, Edit, Trash2, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../backend/convex/_generated/api";
import { toast } from "sonner";

export function AdminBlogsPage() {
  const blogs = useQuery(api.blogs.getAllBlogs);
  const deleteBlog = useMutation(api.blogs.deleteBlog);
  const [searchTerm, setSearchTerm] = useState("");

  if (blogs === undefined) {
    return <div className="p-8 text-slate-500">Loading blogs...</div>;
  }

  // Calculate stats
  const publishedCount = blogs.filter((b) => b.status === "published").length;
  const draftCount = blogs.filter((b) => b.status === "draft").length;
  const archivedCount = blogs.filter((b) => b.status === "archived").length;

  // Filter by search
  const filteredBlogs = blogs.filter((blog) =>
    blog.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (id: any) => {
    if (confirm("Are you sure you want to delete this blog?")) {
      try {
        await deleteBlog({ id });
        toast.success("Blog deleted successfully");
      } catch (error) {
        toast.error("Failed to delete blog");
      }
    }
  };

  return (
    <div className="flex flex-1 flex-col p-8 md:p-12 max-w-6xl mx-auto w-full">
      {/* Header & Create Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="font-['Playfair_Display'] text-3xl md:text-4xl font-normal tracking-tight text-slate-900">
            Blogs
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage archived blogs, editorial review details, and subscriber access tiers.
          </p>
        </div>
        
        <Link to="/admin/new">
          <Button
            type="button"
            className="self-start px-4 py-2 text-xs font-medium shadow-sm bg-[#1a2e2b] hover:bg-[#12201e] text-white rounded-full sm:self-auto"
          >
            <Plus aria-hidden="true" className="mr-2 size-4" />
            <span>Create New Blog</span>
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm flex flex-col justify-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Published</p>
          <div className="flex items-end justify-between">
            <h2 className="text-3xl font-bold text-slate-900">{publishedCount}</h2>
            <span className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full border border-emerald-100">Live & Published</span>
          </div>
        </div>
        <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm flex flex-col justify-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Drafts</p>
          <div className="flex items-end justify-between">
            <h2 className="text-3xl font-bold text-slate-900">{draftCount}</h2>
            <span className="text-[10px] font-semibold text-orange-600 bg-orange-50 px-2 py-1 rounded-full border border-orange-100">In Editorial Review</span>
          </div>
        </div>
        <div className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm flex flex-col justify-center">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Archived</p>
          <div className="flex items-end justify-between">
            <h2 className="text-3xl font-bold text-slate-900">{archivedCount}</h2>
            <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-1 rounded-full border border-slate-200">Suspended / Archived</span>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden mt-4">
        
        {/* Search Bar */}
        <div className="p-4 border-b border-slate-200 flex items-center gap-3 bg-slate-50">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <Input 
              placeholder="Search blogs by title..." 
              className="pl-9 bg-white h-9 text-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button variant="outline" size="sm" className="text-slate-600 h-9">
            <Filter className="mr-2 size-3.5" /> All Categories
          </Button>
          <Button variant="outline" size="sm" className="text-slate-600 h-9">
            All Statuses
          </Button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] text-slate-400 uppercase bg-white border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Title</th>
                <th className="px-6 py-4 font-semibold">Category</th>
                <th className="px-6 py-4 font-semibold">Subscription</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBlogs.map((blog) => (
                <tr key={blog._id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 text-slate-500 whitespace-nowrap">
                    {new Date(blog.updatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-900 max-w-[250px] truncate">
                    {blog.title}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-blue-600 bg-blue-50 px-2 py-1 rounded-md text-[11px] font-medium border border-blue-100">
                      {blog.category}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {blog.subscriptionMode === "paid" ? (
                      <span className="text-orange-600 bg-orange-50 px-2 py-1 rounded-md text-[11px] font-medium border border-orange-100">
                        Paid
                      </span>
                    ) : (
                      <span className="text-slate-600 bg-slate-50 px-2 py-1 rounded-md text-[11px] font-medium border border-slate-200">
                        Free
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    {blog.status === "published" ? (
                      <span className="text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md text-[11px] font-medium flex items-center w-fit gap-1.5 border border-emerald-100">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Published
                      </span>
                    ) : blog.status === "archived" ? (
                      <span className="text-slate-600 bg-slate-100 px-2 py-1 rounded-md text-[11px] font-medium flex items-center w-fit gap-1.5 border border-slate-200">
                         Archived
                      </span>
                    ) : (
                      <span className="text-orange-700 bg-orange-50 px-2 py-1 rounded-md text-[11px] font-medium flex items-center w-fit gap-1.5 border border-orange-100">
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500"></span> Draft
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 flex justify-end gap-1">
                    <Link to={`/admin/edit/${blog._id}`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-600">
                        <Edit className="size-4" />
                      </Button>
                    </Link>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-slate-400 hover:text-red-600"
                      onClick={() => handleDelete(blog._id)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </td>
                </tr>
              ))}
              
              {/* Empty State */}
              {filteredBlogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500 text-sm">
                    No blogs found. Create one to get started!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}