import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { slugify, makeExcerpt } from "@/lib/blog";

export const Route = createFileRoute("/_authenticated/new")({
  component: NewPostPage,
});

function NewPostPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [publish, setPublish] = useState(true);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const base = slugify(title);
      const slug = `${base || "post"}-${Math.random().toString(36).slice(2, 7)}`;
      const { data, error } = await supabase
        .from("posts")
        .insert({
          author_id: user.id,
          title: title.trim(),
          slug,
          content: content.trim(),
          excerpt: makeExcerpt(content),
          cover_image_url: coverUrl.trim() || null,
          published: publish,
          published_at: publish ? new Date().toISOString() : null,
        })
        .select("slug")
        .single();
      if (error) throw error;
      toast.success(publish ? "Published" : "Saved as draft");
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
        <h1 className="mt-3 font-display text-3xl font-semibold">Write a new post</h1>

        <form onSubmit={submit} className="mt-8 space-y-6">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="A clear, compelling title"
              required
              maxLength={200}
              className="text-lg"
            />
          </div>
          <div>
            <Label htmlFor="cover">Cover image URL (optional)</Label>
            <Input id="cover" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://…" />
          </div>
          <div>
            <Label htmlFor="content">Content</Label>
            <Textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={18}
              placeholder="Tell your story…"
              required
              className="font-sans text-base leading-relaxed"
            />
            <p className="mt-1 text-xs text-muted-foreground">Separate paragraphs with a blank line.</p>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div>
              <div className="font-medium">Publish immediately</div>
              <div className="text-sm text-muted-foreground">Turn off to save as a draft.</div>
            </div>
            <Switch checked={publish} onCheckedChange={setPublish} />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => navigate({ to: "/me" })}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : publish ? "Publish" : "Save draft"}
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}
