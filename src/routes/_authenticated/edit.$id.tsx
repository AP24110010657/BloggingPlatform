import { createFileRoute, useNavigate, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { makeExcerpt } from "@/lib/blog";

export const Route = createFileRoute("/_authenticated/edit/$id")({
  component: EditPostPage,
});

function EditPostPage() {
  const { id } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const { data: post, isLoading } = useQuery({
    queryKey: ["post-edit", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw notFound();
      return data;
    },
  });

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [publish, setPublish] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (post) {
      setTitle(post.title);
      setContent(post.content);
      setCoverUrl(post.cover_image_url ?? "");
      setPublish(post.published);
    }
  }, [post]);

  if (isLoading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="mx-auto max-w-3xl px-6 py-12">Loading…</div>
      </div>
    );
  }

  if (!post) return null;
  if (user?.id !== post.author_id) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="mx-auto max-w-3xl px-6 py-12">You can only edit your own posts.</div>
      </div>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const wasPublished = post.published;
      const { data, error } = await supabase
        .from("posts")
        .update({
          title: title.trim(),
          content: content.trim(),
          excerpt: makeExcerpt(content),
          cover_image_url: coverUrl.trim() || null,
          published: publish,
          published_at: publish ? (wasPublished ? post.published_at : new Date().toISOString()) : null,
        })
        .eq("id", id)
        .select("slug")
        .single();
      if (error) throw error;
      toast.success("Saved");
      navigate({ to: "/posts/$slug", params: { slug: data.slug } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-3xl px-6 py-12">
        <Link to="/me" className="text-sm text-muted-foreground hover:text-foreground">← My posts</Link>
        <h1 className="mt-3 font-display text-3xl font-semibold">Edit post</h1>

        <form onSubmit={submit} className="mt-8 space-y-6">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={200} className="text-lg" />
          </div>
          <div>
            <Label htmlFor="cover">Cover image URL</Label>
            <Input id="cover" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://…" />
          </div>
          <div>
            <Label htmlFor="content">Content</Label>
            <Textarea id="content" value={content} onChange={(e) => setContent(e.target.value)} rows={18} required />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div>
              <div className="font-medium">Published</div>
              <div className="text-sm text-muted-foreground">Toggle to unpublish or republish.</div>
            </div>
            <Switch checked={publish} onCheckedChange={setPublish} />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => navigate({ to: "/me" })}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
          </div>
        </form>
      </main>
    </div>
  );
}
