import { API_BASE_URL } from "../data/voltaRedonda";

export async function apiRequest(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const config = {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  };

  let response;
  try {
    response = await fetch(url, config);
  } catch {
    throw new Error(
      "Nao foi possivel conectar ao servidor. Verifique sua internet ou aguarde alguns segundos."
    );
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const detalheCampos = data?.campos
      ? Object.values(data.campos).join(" | ")
      : null;
    const mensagem =
      detalheCampos ||
      data?.mensagem ||
      data?.erro ||
      `Erro inesperado (${response.status})`;
    throw new Error(mensagem);
  }

  return data;
}