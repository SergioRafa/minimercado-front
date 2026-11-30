import { useEffect, useMemo, useState } from "react";
import { LOJA_CONFIG } from "./config/lojaConfig";
import { LOCALIDADES_VOLTA_REDONDA } from "./data/voltaRedonda";
import {
  listarClientesLocais,
  mercadoService,
  salvarClienteLocal,
} from "./services/mercadoService";
import { gerarImagemProduto } from "./utils/produtoImagem";
import { completarAte200Produtos } from "./utils/catalogo200";
import "./styles.css";

function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(valor || 0));
}

function formatarDataHora(data) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(data);
}

function calcularRegrasPedido(subtotalProdutos, dataBase = new Date()) {
  const subtotal = Number(subtotalProdutos || 0);

  let taxaEntrega = 0;
  let descricaoEntrega = "Entrega Gratis";

  if (subtotal <= 0) {
    taxaEntrega = 0;
    descricaoEntrega = "Aguardando itens";
  } else if (subtotal <= 30) {
    taxaEntrega = 3.0;
    descricaoEntrega = "Taxa R$ 3,00 (compras ate R$ 30,00)";
  } else if (subtotal <= 50) {
    taxaEntrega = 2.0;
    descricaoEntrega = "Taxa R$ 2,00 (compras de R$ 30,01 a R$ 50,00)";
  } else {
    taxaEntrega = 0;
    descricaoEntrega = "Entrega Gratis (compras acima de R$ 50,00)";
  }

  const ganhouBrinde = subtotal > 300;
  const totalComEntrega = subtotal + taxaEntrega;
  const previsaoLimite = new Date(dataBase.getTime() + 2 * 60 * 60 * 1000);

  return {
    subtotal,
    taxaEntrega,
    descricaoEntrega,
    totalComEntrega,
    ganhouBrinde,
    dataCompraTexto: formatarDataHora(dataBase),
    previsaoEntregaTexto: formatarDataHora(previsaoLimite),
  };
}

function formatarWhatsApp(valor) {
  const digitos = String(valor || "").replace(/\D/g, "").slice(0, 11);
  if (digitos.length <= 2) return digitos;
  if (digitos.length <= 7) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
  return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

function formatarCep(valor) {
  const digitos = String(valor || "").replace(/\D/g, "").slice(0, 8);
  if (digitos.length <= 5) return digitos;
  return `${digitos.slice(0, 5)}-${digitos.slice(5)}`;
}

function limparBairro(localidade) {
  return String(localidade || "")
    .replace(/\s*-\s*VOLTA REDONDA\s*\/?\s*RJ$/i, "")
    .trim();
}

function montarDetalhesEndereco(dados = {}) {
  const rua = String(dados.rua || "").trim();
  const numero = String(dados.numero || "").trim();
  const cep = formatarCep(dados.cep || "");
  const bairroLimpo = limparBairro(dados.localidade);
  const bairroExibicao =
    bairroLimpo && !/^outra localidade\b/i.test(bairroLimpo)
      ? bairroLimpo
      : "Volta Redonda";
  const cidadeUf =
    bairroLimpo && /^outra localidade\b/i.test(bairroLimpo)
      ? "Outra localidade - Volta Redonda/RJ"
      : `${bairroExibicao} - Volta Redonda/RJ`;
  const referencia = String(dados.referencia || "").trim();

  const linhaRuaNumero = rua
    ? numero
      ? `${rua}, nº ${numero}`
      : rua
    : numero
      ? `Nº ${numero}`
      : "";

  const resumoCurto = [linhaRuaNumero, cidadeUf, cep ? `CEP ${cep}` : ""]
    .filter(Boolean)
    .join(" • ");

  const linhasWhatsApp = [
    linhaRuaNumero,
    cidadeUf,
    cep ? `CEP: ${cep}` : "",
    referencia ? `Referencia: ${referencia}` : "",
  ].filter(Boolean);

  return {
    rua,
    numero,
    cep,
    bairro: cidadeUf,
    referencia,
    linhaRuaNumero,
    resumoCurto,
    linhasWhatsApp,
  };
}

function gerarLinkWhatsApp(venda, clienteObj) {
  const digitosCliente = (clienteObj?.whatsapp || venda.whatsapp || "").replace(/\D/g, "");
  const telefoneDestino = digitosCliente.length >= 10 ? `55${digitosCliente}` : "";

  const linhasItens = (venda.itens || [])
    .map(
      (item) =>
        `• ${item.quantidade}x ${item.produtoNome || item.nome || "Item"} (${formatarMoeda(item.subtotal || item.precoVenda * item.quantidade)})`
    )
    .join("\n");

  const detalhesEnd =
    venda.enderecoDetalhado ||
    montarDetalhesEndereco(clienteObj || {});

  const blocoEndereco = detalhesEnd.linhasWhatsApp?.length
    ? `*Endereco de entrega:*\n${detalhesEnd.linhasWhatsApp.map((l) => `• ${l}`).join("\n")}`
    : `*Endereco de entrega:* ${venda.enderecoEntrega || "Nao informado"}`;

  const resumoFinanceiro = venda.regras
    ? [
        `*Data da compra:* ${venda.regras.dataCompraTexto}`,
        `*Previsao de entrega:* ate ${venda.regras.previsaoEntregaTexto} (ate 2h apos o pedido)`,
        `*Subtotal dos produtos:* ${formatarMoeda(venda.regras.subtotal)}`,
        `*Entrega:* ${venda.regras.taxaEntrega === 0 ? "GRATIS" : formatarMoeda(venda.regras.taxaEntrega)}`,
        `*TOTAL GERAL (com entrega):* ${formatarMoeda(venda.regras.totalComEntrega)}`,
        venda.regras.ganhouBrinde
          ? `*BRINDE SURPRESA:* PARABENS! Pedido acima de R$ 300,00 com brinde surpresa incluso!`
          : "",
      ]
        .filter(Boolean)
        .join("\n")
    : `*TOTAL:* ${formatarMoeda(venda.valorTotal)}`;

  const mensagem = [
    `*MINIMERCADO GUINDANE - VOLTA REDONDA/RJ*`,
    `Pedido *#${venda.id}* registrado com sucesso!`,
    ``,
    `*Cliente:* ${venda.clienteNome}`,
    detalhesEnd.whatsapp || venda.whatsapp
      ? `*WhatsApp:* ${detalhesEnd.whatsapp || venda.whatsapp}`
      : "",
    blocoEndereco,
    linhasItens ? `\n*Itens do Pedido:*\n${linhasItens}` : "",
    ``,
    resumoFinanceiro,
    ``,
    `*AVISO IMPORTANTE DE SEGURANCA:*`,
    `• Todo pagamento e realizado *antecipadamente pelo site* antes da saida para entrega.`,
    `• Nossos entregadores *nao recebem valores no local*, garantindo total seguranca para voce e nossa equipe.`,
    `• Todos os entregadores vao devidamente *uniformizados* e sao colaboradores *fichados conforme a legislacao trabalhista vigente*.`,
  ]
    .filter((linha) => linha !== "")
    .join("\n");

  const textoCodificado = encodeURIComponent(mensagem);
  return telefoneDestino
    ? `https://wa.me/${telefoneDestino}?text=${textoCodificado}`
    : `https://wa.me/?text=${textoCodificado}`;
}

export default function App() {
  const [aba, setAba] = useState("pedido");
  const [modoAcesso, setModoAcesso] = useState("cliente");
  const [pinGestao, setPinGestao] = useState("");
  const PIN_CORRETO = LOJA_CONFIG.pinGestao;

  function alternarModoGestao() {
    if (modoAcesso === "gestao") {
      setModoAcesso("cliente");
      setPinGestao("");
      if (aba === "resumo") setAba("pedido");
      setAviso({ tipo: "sucesso", texto: "Modo Cliente ativado. Dados financeiros ocultos." });
      return;
    }
    if (pinGestao === PIN_CORRETO) {
      setModoAcesso("gestao");
      setPinGestao("");
      setAviso({ tipo: "sucesso", texto: "Modo Gestao ativado para a equipe." });
    } else {
      setAviso({
        tipo: "erro",
        texto: "PIN de gestao invalido. Digite o PIN da equipe (padrao: 1234).",
      });
    }
  }

  const [produtos, setProdutos] = useState([]);
  const [resumo, setResumo] = useState(null);
  const [porCategoria, setPorCategoria] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState(null);

  const [busca, setBusca] = useState("");
  const [categoriaAtiva, setCategoriaAtiva] = useState("Todas");

  const listaBairros = useMemo(
    () =>
      Array.isArray(LOCALIDADES_VOLTA_REDONDA) && LOCALIDADES_VOLTA_REDONDA.length > 0
        ? LOCALIDADES_VOLTA_REDONDA
        : ["Aterrado", "Retiro", "Vila Santa Cecilia", "Outra localidade - Volta Redonda"],
    []
  );

  const [clientes, setClientes] = useState(() => listarClientesLocais());
  const [clienteSelecionadoId, setClienteSelecionadoId] = useState("");
  const [novoNome, setNovoNome] = useState("");
  const [novoWhatsapp, setNovoWhatsapp] = useState("(24) ");
  const [novaRua, setNovaRua] = useState("");
  const [novoNumero, setNovoNumero] = useState("");
  const [novoCep, setNovoCep] = useState("");
  const [novaLocalidade, setNovaLocalidade] = useState(listaBairros[0]);
  const [novaReferencia, setNovaReferencia] = useState("");

  const [pedidoRua, setPedidoRua] = useState("");
  const [pedidoNumero, setPedidoNumero] = useState("");
  const [pedidoCep, setPedidoCep] = useState("");
  const [pedidoLocalidade, setPedidoLocalidade] = useState(listaBairros[0]);
  const [pedidoReferencia, setPedidoReferencia] = useState("");

  const [carrinho, setCarrinho] = useState([]);
  const [vendasRecentes, setVendasRecentes] = useState([]);

  function resolverBairroNaLista(localidadeCliente) {
    const limpa = limparBairro(localidadeCliente).toLowerCase();
    if (!limpa) return listaBairros[0];
    const match = listaBairros.find(
      (b) => limparBairro(b).toLowerCase() === limpa
    );
    return match || localidadeCliente;
  }

  function selecionarCliente(idStr) {
    setClienteSelecionadoId(idStr);
    const encontrado = clientes.find((c) => String(c.id) === String(idStr));
    if (encontrado) {
      setPedidoRua(encontrado.rua || "");
      setPedidoNumero(encontrado.numero || "");
      setPedidoCep(formatarCep(encontrado.cep || ""));
      setPedidoLocalidade(resolverBairroNaLista(encontrado.localidade));
      setPedidoReferencia(encontrado.referencia || "");
    }
  }

  function buscarDados() {
    return Promise.all([
      mercadoService.listarProdutos(),
      mercadoService.resumoFinanceiro(),
      mercadoService.valorPorCategoria(),
    ]);
  }

  function aplicarDados([listaProdutos, dadosResumo, dadosCategorias]) {
    setProdutos(completarAte200Produtos(Array.isArray(listaProdutos) ? listaProdutos : [], 200));
    setResumo(dadosResumo);
    setPorCategoria(dadosCategorias || {});
  }

  async function atualizarDados() {
    setCarregando(true);
    try {
      aplicarDados(await buscarDados());
    } catch (err) {
      setAviso({ tipo: "erro", texto: err.message });
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    let ativo = true;
    buscarDados()
      .then((dados) => {
        if (ativo) aplicarDados(dados);
      })
      .catch((err) => {
        if (ativo) setAviso({ tipo: "erro", texto: err.message });
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, []);

  const categoriasDisponiveis = useMemo(() => {
    const unicas = Array.from(new Set(produtos.map((p) => p.categoria))).filter(Boolean);
    return ["Todas", ...unicas];
  }, [produtos]);

  const produtosFiltrados = useMemo(() => {
    return produtos.filter((p) => {
      const bateCategoria =
        categoriaAtiva === "Todas" || p.categoria === categoriaAtiva;
      const bateNome = p.nome.toLowerCase().includes(busca.trim().toLowerCase());
      return bateCategoria && bateNome;
    });
  }, [produtos, categoriaAtiva, busca]);

  const subtotalCarrinho = useMemo(() => {
    return carrinho.reduce(
      (acc, item) => acc + item.precoVenda * item.quantidade,
      0
    );
  }, [carrinho]);

  const regrasCarrinho = useMemo(
    () => calcularRegrasPedido(subtotalCarrinho),
    [subtotalCarrinho]
  );

  function adicionarAoCarrinho(produto) {
    setAviso(null);
    if (produto.quantidadeEstoque <= 0) {
      setAviso({ tipo: "erro", texto: "Este item esta sem estoque no momento." });
      return;
    }
    setCarrinho((atual) => {
      const existente = atual.find((i) => i.produtoId === produto.id);
      if (existente) {
        if (existente.quantidade + 1 > produto.quantidadeEstoque) {
          setAviso({
            tipo: "erro",
            texto: `Limite disponivel em estoque: ${produto.quantidadeEstoque} unidade(s).`,
          });
          return atual;
        }
        return atual.map((i) =>
          i.produtoId === produto.id
            ? { ...i, quantidade: i.quantidade + 1 }
            : i
        );
      }
      return [
        ...atual,
        {
          produtoId: produto.id,
          nome: produto.nome,
          precoVenda: produto.precoVenda,
          quantidade: 1,
          estoqueMax: produto.quantidadeEstoque,
        },
      ];
    });
  }

  function alterarQuantidade(produtoId, delta) {
    setCarrinho((atual) =>
      atual
        .map((item) => {
          if (item.produtoId !== produtoId) return item;
          const novaQtd = item.quantidade + delta;
          if (novaQtd > item.estoqueMax) {
            setAviso({
              tipo: "erro",
              texto: `Estoque maximo para ${item.nome}: ${item.estoqueMax}.`,
            });
            return item;
          }
          return { ...item, quantidade: novaQtd };
        })
        .filter((item) => item.quantidade > 0)
    );
  }

  function handleCadastrarCliente(e) {
    e.preventDefault();
    const digitosZap = novoWhatsapp.replace(/\D/g, "");
    const digitosCep = novoCep.replace(/\D/g, "");

    if (!novoNome.trim()) {
      setAviso({ tipo: "erro", texto: "Informe o nome do cliente." });
      return;
    }
    if (digitosZap.length < 10) {
      setAviso({
        tipo: "erro",
        texto: "Informe um WhatsApp valido com DDD (ex.: (24) 99999-9999).",
      });
      return;
    }
    if (!novaRua.trim()) {
      setAviso({ tipo: "erro", texto: "Informe a rua ou logradouro para entrega." });
      return;
    }
    if (!novoNumero.trim()) {
      setAviso({ tipo: "erro", texto: "Informe o numero do endereco para entrega." });
      return;
    }
    if (digitosCep.length !== 8) {
      setAviso({
        tipo: "erro",
        texto: "Informe um CEP valido com 8 digitos (ex.: 27257-290).",
      });
      return;
    }

    const salvo = salvarClienteLocal({
      nome: novoNome,
      whatsapp: novoWhatsapp,
      rua: novaRua,
      numero: novoNumero,
      cep: formatarCep(novoCep),
      localidade: novaLocalidade,
      referencia: novaReferencia,
    });

    const endSalvo = montarDetalhesEndereco(salvo);
    setClientes((prev) => [salvo, ...prev]);
    setClienteSelecionadoId(String(salvo.id));
    setPedidoRua(salvo.rua || "");
    setPedidoNumero(salvo.numero || "");
    setPedidoCep(salvo.cep || "");
    setPedidoLocalidade(resolverBairroNaLista(salvo.localidade));
    setPedidoReferencia(salvo.referencia || "");

    setNovoNome("");
    setNovoWhatsapp("(24) ");
    setNovaRua("");
    setNovoNumero("");
    setNovoCep("");
    setNovaReferencia("");

    setAviso({
      tipo: "sucesso",
      texto: `Cliente ${salvo.nome} cadastrado (${endSalvo.resumoCurto}).`,
    });
    setAba("pedido");
  }

  async function handleFinalizarPedido() {
    if (carrinho.length === 0) {
      setAviso({ tipo: "erro", texto: "Escolha pelo menos 1 produto antes de finalizar." });
      return;
    }

    const digitosCepPedido = pedidoCep.replace(/\D/g, "");
    if (!pedidoRua.trim() || !pedidoNumero.trim() || digitosCepPedido.length !== 8) {
      setAviso({
        tipo: "erro",
        texto: "Para entrega, preencha Rua, Numero e CEP valido (ex.: 27257-290).",
      });
      return;
    }

    const cliente = clientes.find((c) => String(c.id) === String(clienteSelecionadoId));
    const detalhesEnd = montarDetalhesEndereco({
      rua: pedidoRua,
      numero: pedidoNumero,
      cep: pedidoCep,
      localidade: pedidoLocalidade,
      referencia: pedidoReferencia,
    });

    const nomeBase = cliente ? cliente.nome : "CLIENTE ENTREGA";
    const zapBase = cliente ? cliente.whatsapp : "";
    const identificadorClienteApi = `${nomeBase} — ${detalhesEnd.resumoCurto}${
      zapBase ? ` — Zap ${zapBase}` : ""
    }`;

    const itensSnapshot = [...carrinho];
    const regrasSnapshot = calcularRegrasPedido(subtotalCarrinho, new Date());

    setEnviando(true);
    setAviso(null);
    try {
      const vendaCriada = await mercadoService.registrarVenda({
        clienteNome: identificadorClienteApi,
        itens: itensSnapshot.map((item) => ({
          produtoId: item.produtoId,
          quantidade: item.quantidade,
        })),
      });

      const vendaCompleta = {
        ...vendaCriada,
        itens: vendaCriada.itens?.length ? vendaCriada.itens : itensSnapshot,
        clienteObj: cliente || null,
        nomeClienteLimpo: nomeBase,
        whatsapp: zapBase,
        enderecoEntrega: detalhesEnd.resumoCurto,
        enderecoDetalhado: {
          ...detalhesEnd,
          whatsapp: zapBase,
        },
        regras: regrasSnapshot,
      };

      setVendasRecentes((prev) => [vendaCompleta, ...prev]);
      setCarrinho([]);
      setAviso({
        tipo: "sucesso",
        texto: `Pedido #${vendaCriada.id} concluido! Total: ${formatarMoeda(regrasSnapshot.totalComEntrega)} • Entrega ate ${regrasSnapshot.previsaoEntregaTexto}.${regrasSnapshot.ganhouBrinde ? " Inclui BRINDE SURPRESA!" : ""}`,
        linkWhatsApp: gerarLinkWhatsApp(vendaCompleta, cliente),
      });
      await atualizarDados();
    } catch (err) {
      setAviso({ tipo: "erro", texto: err.message });
    } finally {
      setEnviando(false);
    }
  }

  async function handleCancelarVenda(vendaId) {
    setEnviando(true);
    setAviso(null);
    try {
      const cancelada = await mercadoService.cancelarVenda(vendaId);
      setVendasRecentes((prev) =>
        prev.map((v) => (v.id === vendaId ? { ...v, ...cancelada } : v))
      );
      setAviso({
        tipo: "sucesso",
        texto: `Pedido #${vendaId} cancelado e produtos devolvidos ao estoque.`,
      });
      await atualizarDados();
    } catch (err) {
      setAviso({ tipo: "erro", texto: err.message });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="app-container">
      <header className="topo">
        <div>
          <h1>Minimercado Guindane</h1>
          <p>Atendimento e Entregas • Volta Redonda - RJ</p>
        </div>
        <div className="controles-topo">
          <button className="btn-secundario" onClick={atualizarDados} disabled={carregando}>
            {carregando ? "Atualizando..." : "Atualizar Lista"}
          </button>

          <div className="caixa-modo">
            <span className="badge-modo">
              {modoAcesso === "gestao" ? "MODO GESTAO" : "MODO CLIENTE"}
            </span>
            {modoAcesso === "cliente" && (
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="PIN (1234)"
                className="input-pin"
                value={pinGestao}
                onChange={(e) => setPinGestao(e.target.value)}
              />
            )}
            <button
              type="button"
              className="btn-modo"
              onClick={alternarModoGestao}
            >
              {modoAcesso === "gestao" ? "Sair da Gestao" : "Entrar na Gestao"}
            </button>
          </div>
        </div>
      </header>

      <div className="banner-seguranca">
        <strong>AVISO DE SEGURANCA E ENTREGA:</strong> Todos os pagamentos sao realizados{" "}
        <u>antecipadamente pelo site</u>. Para seguranca de clientes e colaboradores,{" "}
        <strong>nossos entregadores nao recebem valores no local</strong>. Todos atuam{" "}
        <strong>uniformizados</strong> e sao profissionais{" "}
        <strong>fichados conforme a legislacao trabalhista vigente</strong>.
      </div>

      <div className="faixa-regras-loja">
        <span>
          <strong>Prazo:</strong> Entrega em ate 2h apos o pedido
        </span>
        <span>
          <strong>Ate R$ 30:</strong> Entrega R$ 3,00
        </span>
        <span>
          <strong>R$ 30,01 a R$ 50:</strong> Entrega R$ 2,00
        </span>
        <span>
          <strong>Acima de R$ 50:</strong> Entrega GRATIS
        </span>
        <span className="destaque-brinde">
          <strong>Acima de R$ 300:</strong> Ganha BRINDE SURPRESA!
        </span>
      </div>

      <nav className="menu-abas">
        <button
          className={aba === "pedido" ? "aba ativa" : "aba"}
          onClick={() => setAba("pedido")}
        >
          1. Fazer Pedido ({carrinho.reduce((s, i) => s + i.quantidade, 0)})
        </button>
        <button
          className={aba === "cliente" ? "aba ativa" : "aba"}
          onClick={() => setAba("cliente")}
        >
          2. Cadastrar Cliente ({clientes.length})
        </button>
        {modoAcesso === "gestao" && (
          <button
            className={aba === "resumo" ? "aba ativa" : "aba"}
            onClick={() => setAba("resumo")}
          >
            3. Resumo da Loja
          </button>
        )}
      </nav>

      {aviso && (
        <div className={`alerta ${aviso.tipo}`}>
          <span>{aviso.texto}</span>
          <div className="alerta-acoes">
            {aviso.linkWhatsApp && (
              <a
                href={aviso.linkWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp"
              >
                Enviar Comprovante no WhatsApp
              </a>
            )}
            <button onClick={() => setAviso(null)}>Fechar</button>
          </div>
        </div>
      )}

      {aba === "cliente" && (
        <section className="card-largo">
          <h2>Cadastro de Cliente e Endereco de Entrega (Volta Redonda - RJ)</h2>
          <p className="ajuda">
            Informe nome, WhatsApp, rua, numero e CEP para entregas sem atrasos.
          </p>

          <form onSubmit={handleCadastrarCliente} className="form-cliente">
            <label>
              Nome completo *
              <input
                type="text"
                placeholder="EX.: MARIA APARECIDA SILVA"
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value.toUpperCase())}
              />
            </label>

            <label>
              WhatsApp (DDD 24) *
              <input
                type="tel"
                placeholder="(24) 99999-9999"
                value={novoWhatsapp}
                onChange={(e) => setNovoWhatsapp(formatarWhatsApp(e.target.value))}
              />
            </label>

            <label>
              Rua / Logradouro *
              <input
                type="text"
                placeholder="EX.: RUA 40 OU AV. PAULO DE FRONTIN"
                value={novaRua}
                onChange={(e) => setNovaRua(e.target.value.toUpperCase())}
              />
            </label>

            <label>
              Numero *
              <input
                type="text"
                placeholder="EX.: 754 OU S/N"
                value={novoNumero}
                onChange={(e) => setNovoNumero(e.target.value.toUpperCase())}
              />
            </label>

            <label>
              CEP *
              <input
                type="text"
                inputMode="numeric"
                maxLength={9}
                placeholder="27257-290"
                value={novoCep}
                onChange={(e) => setNovoCep(formatarCep(e.target.value))}
              />
            </label>

            <label>
              Bairro / Localidade em Volta Redonda *
              <select
                value={novaLocalidade}
                onChange={(e) => setNovaLocalidade(e.target.value)}
              >
                {listaBairros.map((bairro) => (
                  <option key={bairro} value={bairro}>
                    {bairro}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Complemento / Ponto de referencia (opcional)
              <input
                type="text"
                placeholder="EX.: CASA B OU PROXIMO A PADARIA"
                value={novaReferencia}
                onChange={(e) => setNovaReferencia(e.target.value.toUpperCase())}
              />
            </label>

            <button type="submit" className="btn-principal">
              Salvar Cliente e Voltar ao Pedido
            </button>
          </form>

          {clientes.length > 0 && (
            <div className="lista-clientes">
              <h3>Clientes cadastrados neste aparelho</h3>
              {clientes.map((c) => {
                const det = montarDetalhesEndereco(c);
                return (
                  <div key={c.id} className="item-cliente">
                    <div>
                      <strong>{c.nome}</strong>
                      <span>
                        {c.whatsapp} • {det.resumoCurto}
                        {det.referencia ? ` • Ref.: ${det.referencia}` : ""}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn-secundario"
                      onClick={() => {
                        selecionarCliente(String(c.id));
                        setAba("pedido");
                      }}
                    >
                      Selecionar
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {aba === "pedido" && (
        <div className="grade-pedido">
          <section className="coluna-produtos">
            <div className="filtros">
              <input
                type="text"
                className="campo-busca"
                placeholder="Digite o nome do produto (ex.: Arroz, Leite, Sabao)..."
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
              />
              <div className="categorias-pills">
                {categoriasDisponiveis.map((cat) => (
                  <button
                    key={cat}
                    className={categoriaAtiva === cat ? "pill ativa" : "pill"}
                    onClick={() => setCategoriaAtiva(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {carregando ? (
              <div className="carregando">
                Carregando produtos da loja... (pode levar alguns segundos na primeira abertura)
              </div>
            ) : (
              <div className="lista-produtos">
                {produtosFiltrados.map((prod) => {
                  const qtdNoCarrinho =
                    carrinho.find((i) => i.produtoId === prod.id)?.quantidade || 0;
                  const semEstoque = prod.quantidadeEstoque <= 0;
                  const ultimasUnidades =
                    prod.quantidadeEstoque > 0 && prod.quantidadeEstoque <= 5;
                  const atingiuLimite =
                    !semEstoque && qtdNoCarrinho >= prod.quantidadeEstoque;

                  return (
                    <div
                      key={prod.id}
                      className={`card-produto ${
                        semEstoque
                          ? "card-esgotado"
                          : ultimasUnidades
                          ? "card-ultimas"
                          : ""
                      }`}
                    >
                      <div>
                        <img src={gerarImagemProduto(prod)} alt={prod.nome} className="img-produto" loading="lazy" />
                        <div className="topo-card-produto">
                          <span className="tag-categoria">{prod.categoria}</span>
                          {semEstoque ? (
                            <span className="badge-estoque esgotado">ESGOTADO</span>
                          ) : ultimasUnidades ? (
                            <span className="badge-estoque ultimas">
                              ULTIMAS UNIDADES
                            </span>
                          ) : null}
                          {prod.ficticio && (
                            <span className="badge-estoque demonstracao">
                              DEMONSTRACAO
                            </span>
                          )}
                        </div>

                        <h3>{prod.nome}</h3>
                        <p className="preco">{formatarMoeda(prod.precoVenda)}</p>
                        <small
                          className={`estoque ${
                            semEstoque
                              ? "estoque-zero"
                              : ultimasUnidades
                              ? "estoque-baixo"
                              : ""
                          }`}
                        >
                          Disponivel: {prod.quantidadeEstoque} un.
                          {qtdNoCarrinho > 0
                            ? ` • Na sacola: ${qtdNoCarrinho}`
                            : ""}
                        </small>
                      </div>

                      <button
                        className="btn-adicionar"
                        disabled={prod.ficticio || semEstoque || atingiuLimite}
                        onClick={() => adicionarAoCarrinho(prod)}
                      >
                        {prod.ficticio
                          ? "Indisponivel para venda"
                          : semEstoque
                          ? "Sem Estoque"
                          : atingiuLimite
                          ? "Limite na Sacola"
                          : "+ Adicionar"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <aside className="coluna-carrinho">
            <h2>Sacola do Pedido</h2>

            <div className="bloco-cliente-pedido">
              <label>Quem esta comprando?</label>
              <select
                value={clienteSelecionadoId}
                onChange={(e) => selecionarCliente(e.target.value)}
              >
                <option value="">CLIENTE AVULSO (PREENCHER ENDERECO ABAIXO)</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} — {limparBairro(c.localidade)} ({c.whatsapp})
                  </option>
                ))}
              </select>

              <div className="campos-endereco-pedido">
                <label>
                  Rua / Logradouro *
                  <input
                    type="text"
                    placeholder="EX.: RUA 40 OU AV. PAULO DE FRONTIN"
                    value={pedidoRua}
                    onChange={(e) => setPedidoRua(e.target.value.toUpperCase())}
                  />
                </label>

                <label>
                  Numero *
                  <input
                    type="text"
                    placeholder="EX.: 754"
                    value={pedidoNumero}
                    onChange={(e) => setPedidoNumero(e.target.value.toUpperCase())}
                  />
                </label>

                <label>
                  CEP *
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={9}
                    placeholder="27257-290"
                    value={pedidoCep}
                    onChange={(e) => setPedidoCep(formatarCep(e.target.value))}
                  />
                </label>

                <label>
                  Bairro / Localidade *
                  <select
                    value={pedidoLocalidade}
                    onChange={(e) => setPedidoLocalidade(e.target.value)}
                  >
                    {listaBairros.map((bairro) => (
                      <option key={bairro} value={bairro}>
                        {bairro}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Complemento / Referencia (opcional)
                  <input
                    type="text"
                    placeholder="EX.: CASA, APTO, PROXIMO A PADARIA"
                    value={pedidoReferencia}
                    onChange={(e) => setPedidoReferencia(e.target.value.toUpperCase())}
                  />
                </label>
              </div>

              <button
                type="button"
                className="btn-link"
                onClick={() => setAba("cliente")}
              >
                + Cadastrar novo cliente de Volta Redonda
              </button>
            </div>

            {carrinho.length === 0 ? (
              <p className="vazio">
                Sua sacola esta vazia. Toque em "+ Adicionar" nos produtos ao lado.
              </p>
            ) : (
              <div className="itens-carrinho">
                {carrinho.map((item) => (
                  <div key={item.produtoId} className="linha-carrinho">
                    <div>
                      <strong>{item.nome}</strong>
                      <span>
                        {formatarMoeda(item.precoVenda)} cada • Subtotal:{" "}
                        {formatarMoeda(item.precoVenda * item.quantidade)}
                      </span>
                    </div>
                    <div className="controles-qtd">
                      <button onClick={() => alterarQuantidade(item.produtoId, -1)}>-</button>
                      <span>{item.quantidade}</span>
                      <button onClick={() => alterarQuantidade(item.produtoId, 1)}>+</button>
                    </div>
                  </div>
                ))}

                <div className="box-detalhes-entrega">
                  <div className="linha-resumo-pedido">
                    <span>Data da compra:</span>
                    <strong>{regrasCarrinho.dataCompraTexto}</strong>
                  </div>
                  <div className="linha-resumo-pedido">
                    <span>Entrega prevista:</span>
                    <strong>Ate {regrasCarrinho.previsaoEntregaTexto} (ate 2h)</strong>
                  </div>
                  <div className="linha-resumo-pedido">
                    <span>Subtotal dos itens:</span>
                    <strong>{formatarMoeda(regrasCarrinho.subtotal)}</strong>
                  </div>
                  <div className="linha-resumo-pedido">
                    <span>Entrega ({regrasCarrinho.descricaoEntrega}):</span>
                    <strong>
                      {regrasCarrinho.taxaEntrega === 0
                        ? "GRATIS"
                        : formatarMoeda(regrasCarrinho.taxaEntrega)}
                    </strong>
                  </div>

                  {regrasCarrinho.ganhouBrinde && (
                    <div className="selo-brinde">
                      PARABENS! Compras acima de R$ 300,00 ganham <strong>BRINDE SURPRESA</strong>!
                    </div>
                  )}
                </div>

                <div className="total-pedido">
                  <span>Total a pagar pelo site:</span>
                  <strong>{formatarMoeda(regrasCarrinho.totalComEntrega)}</strong>
                </div>

                <div className="nota-entrega-sacola">
                  Pagamento antecipado pelo site. Entregadores uniformizados, fichados pela nova lei trabalhista e sem cobranca na entrega.
                </div>

                <button
                  className="btn-principal"
                  disabled={enviando}
                  onClick={handleFinalizarPedido}
                >
                  {enviando ? "Registrando..." : "Confirmar Pedido"}
                </button>
              </div>
            )}

            {vendasRecentes.length > 0 && (
              <div className="historico-sessao">
                <h3>Pedidos feitos agora</h3>
                {vendasRecentes.map((v) => {
                  const det = v.enderecoDetalhado;
                  return (
                    <div key={v.id} className="card-venda-recente">
                      <div>
                        <strong>
                          Pedido #{v.id} •{" "}
                          {formatarMoeda(v.regras ? v.regras.totalComEntrega : v.valorTotal)}
                        </strong>
                        <span>{v.nomeClienteLimpo || v.clienteNome}</span>
                        {det ? (
                          <div className="bloco-endereco-card">
                            {det.linhaRuaNumero && <small>{det.linhaRuaNumero}</small>}
                            {det.bairro && (
                              <small>
                                {det.bairro}
                                {det.cep ? ` • CEP ${det.cep}` : ""}
                              </small>
                            )}
                            {det.referencia && <small>Ref.: {det.referencia}</small>}
                            {det.whatsapp && <small>Zap: {det.whatsapp}</small>}
                          </div>
                        ) : (
                          <span>{v.clienteNome}</span>
                        )}
                        {v.regras && (
                          <small>
                            Compra: {v.regras.dataCompraTexto} • Entrega ate:{" "}
                            {v.regras.previsaoEntregaTexto}
                          </small>
                        )}
                        {v.regras?.ganhouBrinde && (
                          <small className="texto-brinde">Inclui BRINDE SURPRESA!</small>
                        )}
                        <small>Situacao: {v.status}</small>
                      </div>
                      <div className="acoes-venda-recente">
                        <a
                          href={gerarLinkWhatsApp(v, v.clienteObj)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-whatsapp-pequeno"
                        >
                          WhatsApp
                        </a>
                        {v.status === "CONCLUIDA" && (
                          <button
                            className="btn-cancelar"
                            disabled={enviando}
                            onClick={() => handleCancelarVenda(v.id)}
                          >
                            Cancelar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        </div>
      )}

      {aba === "resumo" && modoAcesso === "gestao" && (
        <section className="card-largo">
          <h2>Resumo Financeiro e Estoque</h2>
          {resumo && (
            <div className="cards-resumo">
              <div className="kpi">
                <span>Custo Total em Estoque</span>
                <strong>{formatarMoeda(resumo.custoTotalEstoque)}</strong>
              </div>
              <div className="kpi">
                <span>Valor de Venda em Estoque</span>
                <strong>{formatarMoeda(resumo.vendaTotalEstoque)}</strong>
              </div>
              <div className="kpi destaque">
                <span>Lucro Potencial</span>
                <strong>{formatarMoeda(resumo.lucroPotencialEstoque)}</strong>
              </div>
            </div>
          )}

          <h3>Valor em Estoque por Categoria</h3>
          <div className="lista-categorias-resumo">
            {Object.entries(porCategoria).map(([cat, valor]) => (
              <div key={cat} className="linha-categoria">
                <span>{cat}</span>
                <strong>{formatarMoeda(valor)}</strong>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}