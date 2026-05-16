import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { formatDate, readingTime } from "@/lib/blog";
import { CommentSection } from "@/components/CommentSection";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "@tanstack/react-router";

type PostDetail = {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt: string | null;
  cover_image_url: string | null;
  published: boolean;
  published_at: string | null;
  created_at: string;
  author_id: string;
  author: { username: string; display_name: string; avatar_url: string | null; bio: string | null } | null;
};

async function fetchPost(slug: string): Promise<PostDetail> {
  const { data, error } = await supabase
    .from("posts")
    .select("id, title, slug, content, excerpt, cover_image_url, published, published_at, created_at, author_id, author:profiles!posts_author_id_fkey(username, display_name, avatar_url, bio)")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw notFound();
  return data as unknown as PostDetail;
}

export const Route = createFileRoute("/posts/$slug")({
  component: PostPage,
});

function PostPage() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: post, isLoading } = useQuery({
    queryKey: ["post", slug],
    queryFn: () => fetchPost(slug),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="mx-auto max-w-3xl px-6 py-16">
          <div className="h-10 w-3/4 animate-pulse rounded bg-secondary" />
          <div className="mt-4 h-4 w-1/3 animate-pulse rounded bg-secondary" />
          <div className="mt-10 h-96 animate-pulse rounded bg-secondary" />
        </div>
      </div>
    );
  }

  if (!post) return null;

  const isOwner = user?.id === post.author_id;

  const handleDelete = async () => {
    if (!confirm("Delete this post permanently?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Post deleted");
    navigate({ to: "/" });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <article className="mx-auto max-w-3xl px-6 py-12 sm:py-16">
        {!post.published && (
          <div className="mb-6 rounded-md border border-primary/30 bg-primary/5 px-4 py-2 text-sm text-primary">
            This is a draft. Only you can see it.
          </div>
        )}

        <header>
          <Link to="/" className="text-sm text-muted-foreground hover:text-foreground">← Back</Link>
          <h1 className="mt-4 font-display text-4xl font-semibold leading-tight sm:text-5xl">{post.title}</h1>
          <div className="mt-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary/30 to-secondary" />
              <div className="text-sm">
                <div className="font-medium">{post.author?.display_name}</div>
                <div className="text-muted-foreground">
                  {formatDate(post.published_at ?? post.created_at)} · {readingTime(post.content)}
                </div>
              </div>
            </div>
            {isOwner && (
              <div className="flex gap-2">
                <Button asChild variant="outline" size="sm">
                  <Link to="/edit/$id" params={{ id: post.id }}>
                    <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                  </Link>
                </Button>
                <Button onClick={handleDelete} variant="outline" size="sm" className="text-destructive">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        </header>

        {post.cover_image_url && (
          <img
            src={post.cover_image_url}
            alt={post.title}
            className="mt-10 aspect-[16/9] w-full rounded-xl object-cover"
          />
        )}

        <div className="prose-blog mt-10">
          {post.content.split(/\n\n+/).map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        <div className="mt-16 border-t border-border pt-8">
          <CommentSection postId={post.id} />
        </div>
      </article>
    </div>
  );
}
