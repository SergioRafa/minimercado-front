const PALETA_CATEGORIAS = {
  Mercearia: { bg1: "#FEF3C7", bg2: "#FDE68A", cor: "#92400E", emoji: "🛒" },
  Bebidas: { bg1: "#DBEAFE", bg2: "#BFDBFE", cor: "#1E40AF", emoji: "🥤" },
  Limpeza: { bg1: "#CCFBF1", bg2: "#99F6E4", cor: "#115E59", emoji: "🧼" },
  "Laticinios e Frios": { bg1: "#E0E7FF", bg2: "#C7D2FE", cor: "#3730A3", emoji: "🧀" },
  "Hortifruti e Padaria": { bg1: "#DCFCE7", bg2: "#BBF7D0", cor: "#166534", emoji: "🥖" },
  "Higiene Pessoal": { bg1: "#FCE7F3", bg2: "#FBCFE8", cor: "#9D174D", emoji: "🧴" },
  "Acougue e Congelados": { bg1: "#FEE2E2", bg2: "#FECACA", cor: "#991B1B", emoji: "🥩" },
};

function escolherIconeProduto(nome = "", categoria = "") {
  const n = nome.toLowerCase();
  if (n.includes("arroz") || n.includes("feijao") || n.includes("lentilha") || n.includes("grao")) return "🌾";
  if (n.includes("macarrao") || n.includes("lasanha")) return "🍝";
  if (n.includes("cafe")) return "☕";
  if (n.includes("leite") || n.includes("iogurte") || n.includes("nata") || n.includes("cream")) return "🥛";
  if (n.includes("queijo") || n.includes("mussarela") || n.includes("mucarela") || n.includes("requeijao") || n.includes("ricota")) return "🧀";
  if (n.includes("manteiga") || n.includes("margarina")) return "🧈";
  if (n.includes("ovo")) return "🥚";
  if (n.includes("pao") || n.includes("bisnaguinha") || n.includes("torrada")) return "🥖";
  if (n.includes("bolo")) return "🍰";
  if (n.includes("banana")) return "🍌";
  if (n.includes("maca")) return "🍎";
  if (n.includes("laranja") || n.includes("limao") || n.includes("tangerina")) return "🍊";
  if (n.includes("uva")) return "🍇";
  if (n.includes("melancia")) return "🍉";
  if (n.includes("abacaxi")) return "🍍";
  if (n.includes("manga") || n.includes("mamao")) return "🥭";
  if (n.includes("tomate") || n.includes("molho") || n.includes("extrato") || n.includes("ketchup")) return "🍅";
  if (n.includes("batata")) return "🥔";
  if (n.includes("cenoura")) return "🥕";
  if (n.includes("cebola") || n.includes("alho")) return "🧅";
  if (n.includes("alface") || n.includes("couve") || n.includes("cheiro")) return "🥬";
  if (n.includes("agua")) return "💧";
  if (n.includes("refrigerante") || n.includes("tonica")) return "🥤";
  if (n.includes("suco") || n.includes("nectar") || n.includes("cha")) return "🧃";
  if (n.includes("energetico") || n.includes("isotonico")) return "⚡";
  if (n.includes("detergente") || n.includes("sabao") || n.includes("amaciante") || n.includes("alvejante")) return "🫧";
  if (n.includes("desinfetante") || n.includes("agua sanitaria") || n.includes("cloro") || n.includes("limpa")) return "✨";
  if (n.includes("papel") || n.includes("guardanapo") || n.includes("toalha")) return "🧻";
  if (n.includes("esponja") || n.includes("pano") || n.includes("luva")) return "🧽";
  if (n.includes("sabonete") || n.includes("shampoo") || n.includes("condicionador")) return "🧴";
  if (n.includes("dental") || n.includes("escova") || n.includes("bucal")) return "🪥";
  if (n.includes("frango") || n.includes("nuggets")) return "🍗";
  if (n.includes("carne") || n.includes("alcatra") || n.includes("hamburguer") || n.includes("bacon") || n.includes("linguica")) return "🥩";
  if (n.includes("pizza")) return "🍕";
  if (n.includes("biscoito") || n.includes("wafer")) return "🍪";
  if (n.includes("azeite") || n.includes("oleo")) return "🫗";
  if (n.includes("atum") || n.includes("sardinha")) return "🐟";

  return PALETA_CATEGORIAS[categoria]?.emoji || "🛍️";
}

function escaparXml(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function gerarImagemProduto(produto) {
  if (produto?.imagemUrl) return produto.imagemUrl;

  const categoria = produto?.categoria || "Mercearia";
  const nome = produto?.nome || "Produto";
  const tema = PALETA_CATEGORIAS[categoria] || PALETA_CATEGORIAS.Mercearia;
  const icone = escolherIconeProduto(nome, categoria);
  const sigla = nome
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || "")
    .join("")
    .toUpperCase();

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${tema.bg1}"/>
          <stop offset="100%" stop-color="${tema.bg2}"/>
        </linearGradient>
      </defs>
      <rect width="320" height="180" rx="14" fill="url(#g)"/>
      <circle cx="275" cy="35" r="45" fill="#ffffff" fill-opacity="0.35"/>
      <circle cx="45" cy="155" r="55" fill="#ffffff" fill-opacity="0.28"/>
      <rect x="14" y="14" width="44" height="22" rx="11" fill="#ffffff" fill-opacity="0.85"/>
      <text x="36" y="29" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" font-weight="bold" fill="${tema.cor}">${escaparXml(sigla)}</text>
      <text x="160" y="96" text-anchor="middle" font-size="56">${icone}</text>
      <text x="160" y="152" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="${tema.cor}">${escaparXml(categoria.toUpperCase())}</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}