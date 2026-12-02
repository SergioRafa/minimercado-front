const API_BASE_URL = "http://localhost:8081";
const TOKEN_KEY = "minimercado_jwt_token";

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Accept": "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    throw new Error(`Erro na API (${response.status}) em ${path}`);
  }

  return response.json();
}

function buscarProdutos() {
  return apiRequest("/produtos");
}

function buscarProdutoPorId(id) {
  return apiRequest(`/produtos/${id}`);
}

function buscarResumoFinanceiro() {
  return apiRequest("/produtos/financeiro/resumo");
}
