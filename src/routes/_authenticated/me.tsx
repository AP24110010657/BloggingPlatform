import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { formatDate } from "@/lib/blog";
import { Pencil } from "lucide-react";

export const Route = createFileRoute("/_authenticated/me")({
  component: MePage,
});

function MePage() {
  const { user, profile, refreshProfile } = useAuth();

  const { data: posts } = useQuery({
    queryKey: ["my-posts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("id, title, slug, published, published_at, created_at, updated_at")
        .eq("author_id", user!.id)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setBio(profile.bio ?? "");
    }
  }, [profile]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: displayName.trim(), bio: bio.trim() || null })
      .eq("id", user.id);
    setSavingProfile(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Profile updated");
      refreshProfile();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="mx-auto max-w-4xl px-6 py-12">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold">Your dashboard</h1>
            <p className="mt-1 text-muted-foreground">@{profile?.username}</p>
          </div>
          <Button asChild>
            <Link to="/new">New post</Link>
          </Button>
        </div>

        <section className="mt-10">
          <h2 className="font-display text-xl font-semibold">Your posts</h2>
          <div className="mt-4 divide-y divide-border rounded-lg border border-border bg-card">
            {posts?.length === 0 && (
              <div className="p-6 text-sm text-muted-foreground">No posts yet. <Link to="/new" className="text-primary hover:underline">Write your first one.</Link></div>
            )}
            {posts?.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link to="/posts/$slug" params={{ slug: p.slug }} className="truncate font-medium hover:text-primary">
                      {p.title}
                    </Link>
                    {p.published ? (
                      <Badge variant="secondary" className="text-xs">Published</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">Draft</Badge>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {p.published ? `Published ${formatDate(p.published_at)}` : `Updated ${formatDate(p.updated_at)}`}
                  </div>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/edit/$id" params={{ id: p.id }}>
                    <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-xl font-semibold">Profile</h2>
          <form onSubmit={saveProfile} className="mt-4 max-w-lg space-y-4 rounded-lg border border-border bg-card p-6">
            <div>
              <Label htmlFor="dn">Display name</Label>
              <Input id="dn" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required maxLength={80} />
            </div>
            <div>
              <Label htmlFor="bio">Bio</Label>
              <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={3} maxLength={280} placeholder="A short bio…" />
            </div>
            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? "Saving…" : "Save profile"}
            </Button>
          </form>
        </section>
      </main>
    </div>
  );
}
