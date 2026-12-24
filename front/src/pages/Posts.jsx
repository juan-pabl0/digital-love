import { useEffect, useMemo, useState } from "react";
import { api, formatDate } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import Modal from "../components/Modal.jsx";
import AnimatedContent from "../components/reactbits/AnimatedContent.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import SpotlightCard from "../components/reactbits/SpotlightCard.jsx";

const MAX_AVATAR_BYTES = 4 * 1024 * 1024;

function Avatar({ src, name, size = "md" }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const initial = (name?.trim()?.[0] || "?").toUpperCase();

  if (src && failedSrc !== src) {
    return (
      <img
        className={`avatar avatar-${size}`}
        src={src}
        alt={`Foto de perfil de ${name}`}
        loading="lazy"
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <span className={`avatar avatar-${size} avatar-fallback`} aria-hidden="true">
      {initial}
    </span>
  );
}

function AvatarForm({ user, onUpdated, onCancel }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const handleFile = (e) => {
    const picked = e.target.files?.[0];
    setError("");
    if (!picked) return setFile(null);
    if (picked.size > MAX_AVATAR_BYTES) {
      setFile(null);
      return setError("La foto supera el límite de 4 MB.");
    }
    setFile(picked);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return setError("Elegí una imagen JPG, PNG o WebP.");
    setSubmitting(true);
    setError("");
    try {
      const body = new FormData();
      body.append("avatar", file);
      const { user: updated } = await api.uploadAvatar(body);
      onUpdated(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async () => {
    setSubmitting(true);
    setError("");
    try {
      const { user: updated } = await api.deleteAvatar();
      onUpdated(updated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <div className="avatar-preview-wrap">
        <Avatar src={preview || user.avatar_url} name={user.username} size="lg" />
      </div>

      <label className="field">
        <span>Imagen (JPG, PNG o WebP, hasta 4 MB)</span>
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          onChange={handleFile}
          required
        />
      </label>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="actions">
        {user.avatar_url && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleRemove}
            disabled={submitting}
            style={{ marginInlineEnd: "auto" }}
          >
            Quitar foto
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
          Cancelar
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting || !file}>
          {submitting ? "Guardando…" : "Guardar foto"}
        </button>
      </div>
    </form>
  );
}

function ReplyForm({ postId, onCreated }) {
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSending(true);
    setError("");
    try {
      const reply = await api.createReply(postId, content);
      onCreated(reply);
      setContent("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <form className="reply-form" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor={`reply-${postId}`}>
        Responder
      </label>
      <input
        id={`reply-${postId}`}
        type="text"
        placeholder="Escribí una respuesta…"
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
      <button type="submit" className="btn btn-ghost" disabled={sending || !content.trim()}>
        Responder
      </button>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function PostCard({ post, onReply }) {
  return (
    <SpotlightCard className="post" spotlightColor="#fb7185" intensity={0.1}>
      <article className="pad stack">
        <header className="post-head">
          <div className="post-author">
            <Avatar src={post.author_avatar} name={post.author} size="md" />
            <strong>{post.author}</strong>
          </div>
          <time className="muted small" dateTime={new Date(post.created_at).toISOString()}>
            {formatDate(post.created_at)}
          </time>
        </header>

        <p className="post-content">{post.content}</p>

        {post.replies.length > 0 && (
          <ul className="replies">
            {post.replies.map((reply) => (
              <li key={reply.id} className="reply">
                <div className="post-head">
                  <div className="post-author">
                    <Avatar src={reply.author_avatar} name={reply.author} size="sm" />
                    <strong>{reply.author}</strong>
                  </div>
                  <time className="muted small" dateTime={new Date(reply.created_at).toISOString()}>
                    {formatDate(reply.created_at)}
                  </time>
                </div>
                <p>{reply.content}</p>
              </li>
            ))}
          </ul>
        )}

        <ReplyForm postId={post.id} onCreated={(reply) => onReply(post.id, reply)} />
      </article>
    </SpotlightCard>
  );
}

export default function Posts() {
  const { user, updateUser } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);

  useEffect(() => {
    api
      .getPosts()
      .then(setPosts)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSending(true);
    setError("");
    try {
      const created = await api.createPost(content);
      setPosts((prev) => [created, ...prev]);
      setContent("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const handleReply = (postId, reply) => {
    setPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, replies: [...p.replies, reply] } : p))
    );
  };

  const handleAvatarUpdated = (updatedUser) => {
    updateUser(updatedUser);
    setPosts((prev) =>
      prev.map((post) => ({
        ...post,
        author_avatar:
          post.author === updatedUser.username ? updatedUser.avatar_url : post.author_avatar,
        replies: post.replies.map((reply) => ({
          ...reply,
          author_avatar:
            reply.author === updatedUser.username ? updatedUser.avatar_url : reply.author_avatar,
        })),
      }))
    );
    setAvatarOpen(false);
  };

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">
          <BlurText text="Cartas" delay={100} trigger="load" />
        </h1>
        <button
          type="button"
          className="btn btn-ghost avatar-trigger"
          onClick={() => setAvatarOpen(true)}
        >
          <Avatar src={user.avatar_url} name={user.username} size="sm" />
          <span>{user.avatar_url ? "Cambiar foto" : "Foto de perfil"}</span>
        </button>
      </div>

      <form className="composer stack" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="new-post">
          Nueva carta
        </label>
        <textarea
          id="new-post"
          rows={4}
          placeholder="Escribí algo lindo…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <div className="actions">
          <button type="submit" className="btn btn-primary" disabled={sending || !content.trim()}>
            {sending ? "Enviando…" : "Enviar carta"}
          </button>
        </div>
      </form>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {loading && <p className="status" role="status">Cargando cartas…</p>}
      {!loading && posts.length === 0 && !error && (
        <p className="empty">Todavía no hay cartas. Escribí la primera.</p>
      )}

      <div className="post-list">
        {posts.map((post, i) => (
          <AnimatedContent key={post.id} distance={24} duration={0.6} delay={Math.min(i, 6) * 0.05}>
            <PostCard post={post} onReply={handleReply} />
          </AnimatedContent>
        ))}
      </div>

      <Modal open={avatarOpen} onClose={() => setAvatarOpen(false)} title="Tu foto de perfil">
        <AvatarForm
          user={user}
          onUpdated={handleAvatarUpdated}
          onCancel={() => setAvatarOpen(false)}
        />
      </Modal>
    </>
  );
}
