import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { formatDate } from "@/lib/blog";
import { Trash2 } from "lucide-react";

type Comment = {
  id: string;
  content: string;
  created_at: string;
  author_id: string;
  author: { username: string; display_name: string; avatar_url: string | null } | null;
};

async function fetchComments(postId: string): Promise<Comment[]> {
  const { data, error } = await supabase
    .from("comments")
    .select("id, content, created_at, author_id, author:profiles!comments_author_id_fkey(username, display_name, avatar_url)")
    .eq("post_id", postId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as Comment[];
}

export function CommentSection({ postId }: { postId: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data: comments } = useQuery({
    queryKey: ["comments", postId],
    queryFn: () => fetchComments(postId),
  });

  // Realtime
  useEffect(() => {
    const channel = supabase
      .channel(`comments:${postId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "comments", filter: `post_id=eq.${postId}` },
        () => queryClient.invalidateQueries({ queryKey: ["comments", postId] })
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [postId, queryClient]);

  const submit = async () => {
    if (!user) return;
    const content = text.trim();
    if (!content) return;
    setSubmitting(true);
    const { error } = await supabase.from("comments").insert({
      post_id: postId,
      author_id: user.id,
      content,
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setText("");
    queryClient.invalidateQueries({ queryKey: ["comments", postId] });
  };

  const deleteComment = async (id: string) => {
    const { error } = await supabase.from("comments").delete().eq("id", id);
    if (error) toast.error(error.message);
    else queryClient.invalidateQueries({ queryKey: ["comments", postId] });
  };

  return (
    <section>
      <h2 className="font-display text-xl font-semibold">
        Discussion {comments && `(${comments.length})`}
      </h2>

      {user ? (
        <div className="mt-5 space-y-3">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Share your thoughts…"
            rows={3}
            maxLength={2000}
          />
          <div className="flex justify-end">
            <Button onClick={submit} disabled={submitting || !text.trim()}>
              {submitting ? "Posting…" : "Post comment"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-md border border-border bg-secondary/40 px-4 py-3 text-sm">
          <Link to="/auth" className="font-medium text-primary hover:underline">Sign in</Link>{" "}
          to join the conversation.
        </div>
      )}

      <ul className="mt-8 space-y-6">
        {comments?.map((c) => (
          <li key={c.id} className="flex gap-3">
            <div className="h-9 w-9 shrink-0 rounded-full bg-gradient-to-br from-primary/30 to-secondary" />
            <div className="flex-1">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">{c.author?.display_name ?? "Unknown"}</span>
                <span className="text-muted-foreground">·</span>
                <span className="text-muted-foreground">{formatDate(c.created_at)}</span>
                {user?.id === c.author_id && (
                  <button
                    onClick={() => deleteComment(c.id)}
                    className="ml-auto text-muted-foreground hover:text-destructive"
                    aria-label="Delete comment"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm">{c.content}</p>
            </div>
          </li>
        ))}
        {comments && comments.length === 0 && (
          <li className="text-sm text-muted-foreground">No comments yet. Start the conversation.</li>
        )}
      </ul>
    </section>
  );
}
