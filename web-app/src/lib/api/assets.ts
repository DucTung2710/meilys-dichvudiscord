import { apiFetch } from "@/lib/api/client"

export interface UserAsset {
  id: number
  sha256: string
  ext: string
  mime: string
  bytes: number
  url: string
  created_at: string
}

export const assetsApi = {
  list: (accessToken: string) =>
    apiFetch<UserAsset[]>("/assets", { accessToken }),
  upload: (accessToken: string, file: File, challengeToken?: string) => {
    const fd = new FormData()
    fd.append("file", file, file.name)
    return apiFetch<UserAsset>("/assets", {
      method: "POST",
      rawBody: fd,
      accessToken,
      challengeToken,
    })
  },
  remove: (accessToken: string, id: number) =>
    apiFetch<{ ok: true }>(`/assets/${id}`, {
      method: "DELETE",
      accessToken,
    }),
}
