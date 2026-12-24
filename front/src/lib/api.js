const BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? "http://localhost:4000/api" : "/api");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = "GET", body } = {}) {
  const isForm = body instanceof FormData;
  const res = await fetch(`${BASE}${path}`, {
    method,
    credentials: "include",
    headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
    body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(data?.error ?? "Algo salió mal. Probá de nuevo.", res.status);
  }
  return data;
}

export const api = {
  login: (username, password) =>
    request("/auth/login", { method: "POST", body: { username, password } }),
  logout: () => request("/auth/logout", { method: "POST" }),
  me: () => request("/auth/me"),
  uploadAvatar: (formData) => request("/auth/avatar", { method: "PUT", body: formData }),
  deleteAvatar: () => request("/auth/avatar", { method: "DELETE" }),

  getPhotos: () => request("/photos"),
  uploadPhoto: async ({ file, description, is_favorite }) => {
    const signed = await request("/photos/sign", { method: "POST" });
    const form = new FormData();
    form.append("file", file);
    form.append("api_key", signed.apiKey);
    form.append("timestamp", String(signed.timestamp));
    form.append("signature", signed.signature);
    form.append("folder", signed.folder);
    form.append("format", signed.format);
    form.append("type", signed.type);

    const cloudRes = await fetch(
      `https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`,
      { method: "POST", body: form }
    );
    const cloudData = await cloudRes.json().catch(() => null);
    if (!cloudRes.ok || !cloudData?.public_id) {
      throw new ApiError(
        cloudData?.error?.message ?? "No se pudo subir la foto a Cloudinary.",
        cloudRes.status
      );
    }

    return request("/photos", {
      method: "POST",
      body: {
        storage_public_id: cloudData.public_id,
        description,
        is_favorite,
      },
    });
  },
  toggleFavorite: (id) => request(`/photos/${id}/favorite`, { method: "PATCH" }),
  deletePhoto: (id) => request(`/photos/${id}`, { method: "DELETE" }),
  downloadPhoto: async (photo) => {
    const res = await fetch(`${BASE}/photos/${photo.id}/download`, {
      credentials: "include",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new ApiError(data?.error ?? "No se pudo descargar la foto.", res.status);
    }
    const blob = await res.blob();
    const slug = (photo.description || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
    const filename = `${slug || `digital-love-${photo.id}`}.jpg`;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  getPosts: () => request("/posts"),
  createPost: (content) => request("/posts", { method: "POST", body: { content } }),
  createReply: (postId, content) =>
    request(`/posts/${postId}/replies`, { method: "POST", body: { content } }),

  getMusic: () => request("/music"),
  addPlaylist: (url, note) => request("/music/playlists", { method: "POST", body: { url, note } }),
  deletePlaylist: (id) => request(`/music/playlists/${id}`, { method: "DELETE" }),
  addTrack: (url, note) => request("/music/tracks", { method: "POST", body: { url, note } }),
  deleteTrack: (id) => request(`/music/tracks/${id}`, { method: "DELETE" }),

  getAbout: () => request("/about"),
};

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "medium",
  timeStyle: "short",
});

export const formatDate = (value) => dateFormatter.format(new Date(value));
