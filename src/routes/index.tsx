import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Header } from "@/components/Header";
import { formatDate, readingTime } from "@/lib/blog";

type FeedPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_image_url: string | null;
  content: string;
  published_at: string | null;
  author: { username: string; display_name: string; avatar_url: string | null } | null;
};

async function fetchPublishedPosts(): Promise<FeedPost[]> {
  const { data, error } = await supabase
    .from("posts")
    .select("id, title, slug, excerpt, cover_image_url, content, published_at, author:profiles!posts_author_id_fkey(username, display_name, avatar_url)")
    .eq("published", true)
    .order("published_at", { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as unknown as FeedPost[];
}

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
  const { data: posts, isLoading } = useQuery({
    queryKey: ["posts", "feed"],
    queryFn: fetchPublishedPosts,
  });

  const featured = posts?.[0];
  const rest = posts?.slice(1) ?? [];

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <section className="border-b border-border bg-gradient-to-b from-secondary/40 to-transparent">
        <div className="mx-auto max-w-6xl px-6 py-16 sm:py-24">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-primary">The Quill Magazine</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold tracking-tight sm:text-6xl">
            Ideas, stories, and conversations from independent writers.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
            A clean home for long-form writing. Publish your thoughts, follow new perspectives, and join the discussion.
          </p>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-6 py-12">
        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-xl bg-secondary/50" />
            ))}
          </div>
        ) : !posts || posts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
            <h2 className="font-display text-2xl">No stories yet</h2>
            <p className="mt-2 text-muted-foreground">Be the first to publish something.</p>
            <Link
              to="/new"
              className="mt-6 inline-flex rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90"
            >
              Start writing
            </Link>
          </div>
        ) : (
          <>
            {featured && <FeaturedCard post={featured} />}
            {rest.length > 0 && (
              <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
                {rest.map((p) => (
                  <PostCard key={p.id} post={p} />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="mt-16 border-t border-border py-10">
        <div className="mx-auto max-w-6xl px-6 text-sm text-muted-foreground">
          © {new Date().getFullYear()} Quill. Built for writers.
        </div>
      </footer>
    </div>
  );
}

function FeaturedCard({ post }: { post: FeedPost }) {
  return (
    <Link
      to="/posts/$slug"
      params={{ slug: post.slug }}
      className="group grid gap-8 rounded-2xl border border-border bg-card p-6 transition-shadow hover:shadow-[var(--shadow-lift)] md:grid-cols-2 md:p-8"
    >
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-secondary">
        {post.cover_image_url ? (
          <img src={post.cover_image_url} alt={post.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-secondary text-6xl font-display text-primary/40">
            {post.title.charAt(0)}
          </div>
        )}
      </div>
      <div className="flex flex-col justify-center">
        <p className="text-xs font-medium uppercase tracking-wider text-primary">Featured</p>
        <h2 className="mt-3 font-display text-3xl font-semibold leading-tight sm:text-4xl">
          {post.title}
        </h2>
        <p className="mt-3 text-muted-foreground">{post.excerpt}</p>
        <div className="mt-5 flex items-center gap-3 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{post.author?.display_name}</span>
          <span>·</span>
          <span>{formatDate(post.published_at)}</span>
          <span>·</span>
          <span>{readingTime(post.content)}</span>
        </div>
      </div>
    </Link>
  );
}

function PostCard({ post }: { post: FeedPost }) {
  return (
    <Link
      to="/posts/$slug"
      params={{ slug: post.slug }}
      className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-[var(--shadow-soft)]"
    >
      <div className="aspect-[16/10] overflow-hidden bg-secondary">
        {post.cover_image_url ? (
          <img src={post.cover_image_url} alt={post.title} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/15 to-secondary text-5xl font-display text-primary/40">
            {post.title.charAt(0)}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl font-semibold leading-snug group-hover:text-primary">
          {post.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>
        <div className="mt-auto flex items-center gap-2 pt-4 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{post.author?.display_name}</span>
          <span>·</span>
          <span>{formatDate(post.published_at)}</span>
        </div>
      </div>
    </Link>
  );
}
