const rawApiUrl = (import.meta.env.VITE_API_URL || "https://mercado-guindane-cp-api.onrender.com").trim();
const normalizedApiUrl = /^https?:\/\//i.test(rawApiUrl)
  ? rawApiUrl.replace(/\/+$/, "")
  : `https://${rawApiUrl.replace(/^\/+|\/+$/g, "")}`;

export const LOJA_CONFIG = {
  apiUrl: normalizedApiUrl,
  nome: "Minimercado Guindane",
  subtitulo: "Entrega rapida em Volta Redonda e regiao",
  cidade: "Volta Redonda",
  uf: "RJ",
  whatsappNumero: "5524999999999",
  pinGestao: String(import.meta.env.VITE_PIN_GESTAO || "1234"),
  storageClientesKey: "minimercado_guindane_clientes_v1",
  regrasEntrega: {
    prazoHoras: 2,
    freteGratisAcimaDe: 50,
    freteAte30: 3,
    freteEntre30e50: 2,
    brindeSurpresaAcimaDe: 300,
    exigePagamentoAntecipado: true,
    aceitaDinheiroNaEntrega: false,
    entregadoresUniformizadosEFichados: true,
  },
};