import { LOJA_CONFIG } from "../config/lojaConfig";
import { apiRequest } from "./apiClient";

const CLIENTES_KEY = LOJA_CONFIG.storageClientesKey;

export function formatarCaixaAlta(texto) {
  return String(texto || "")
    .replace(/\s+/g, " ")
    .toUpperCase();
}

export const mercadoService = {
  listarProdutos: () => apiRequest("/produtos"),
  resumoFinanceiro: () => apiRequest("/produtos/financeiro/resumo"),
  valorPorCategoria: () => apiRequest("/produtos/valor-por-categoria"),
  registrarVenda: (payload) =>
    apiRequest("/vendas", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  cancelarVenda: (id) =>
    apiRequest(`/vendas/${id}/cancelar`, {
      method: "PATCH",
    }),
};

export function listarClientesLocais() {
  try {
    const raw = localStorage.getItem(CLIENTES_KEY);
    const lista = raw ? JSON.parse(raw) : [];
    return lista.map((c) => ({
      ...c,
      nome: formatarCaixaAlta(c.nome).trim(),
      localidade: formatarCaixaAlta(c.localidade).trim(),
      referencia: formatarCaixaAlta(c.referencia).trim(),
    }));
  } catch {
    return [];
  }
}

export function salvarClienteLocal(cliente) {
  const atuais = listarClientesLocais();
  const novo = {
    id: Date.now(),
    nome: formatarCaixaAlta(cliente.nome).trim(),
    whatsapp: cliente.whatsapp.trim(),
    localidade: formatarCaixaAlta(cliente.localidade).trim(),
    referencia: formatarCaixaAlta(cliente.referencia).trim(),
  };
  const atualizados = [novo, ...atuais];
  localStorage.setItem(CLIENTES_KEY, JSON.stringify(atualizados));
  return novo;
}