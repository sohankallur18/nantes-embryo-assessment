import axios from "axios";

export const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const getFileDownloadUrl = (analysisId: string) => {
  return `${API_BASE_URL}/files/${analysisId}/download`;
};

export const getFileViewUrl = (analysisId: string, filename: string) => {
  return `${API_BASE_URL}/files/${analysisId}/${filename}`;
};
