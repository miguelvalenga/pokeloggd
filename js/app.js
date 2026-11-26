const API_URL = "https://pokeapi.co/api/v2/";
const CHAVE_LOCAL = "pokeloggd-meu-time";
const LIMITE_TIME = 6;

const formPesquisa = document.querySelector("#form-pesquisa");
const pesquisaNome = document.querySelector("#pesquisa-nome");
const pesquisaNumero = document.querySelector("#pesquisa-numero");
const resultadoPesquisa = document.querySelector("#resultado-pesquisa");
const mensagemPesquisa = document.querySelector("#mensagem-pesquisa");

const selecaoGeracao = document.querySelector("#selecao-geracao");
const tituloGeracao = document.querySelector("#titulo-geracao");
const mensagemGeracao = document.querySelector("#mensagem-geracao");
const gridPokedex = document.querySelector("#grid-pokedex");

const mensagemColecao = document.querySelector("#mensagem-colecao");
const gridColecao = document.querySelector("#grid-colecao");
const contadorTime = document.querySelector("#contador-time");

let colecao = [];
let pokemonGeracao = [];
let pokemonPesquisado = null;
let requisicaoGeracao = 0;

const nomesTipos = {
  normal: "Normal",
  fire: "Fogo",
  water: "Água",
  grass: "Planta",
  electric: "Elétrico",
  ice: "Gelo",
  fighting: "Lutador",
  poison: "Venenoso",
  ground: "Terra",
  flying: "Voador",
  psychic: "Psíquico",
  bug: "Inseto",
  rock: "Pedra",
  ghost: "Fantasma",
  dragon: "Dragão",
  dark: "Sombrio",
  steel: "Metal",
  fairy: "Fada"
};

function mostrarMensagem(elemento, texto, tipo) {
  elemento.textContent = texto;
  elemento.className = `mensagem ${tipo}`;
}

function criarObjetoPokemon(dados) {
  const imagem =
    dados.sprites.other["official-artwork"]?.front_default ||
    dados.sprites.front_default;

  return {
    id: dados.id,
    nome: dados.name,
    imagem: imagem,
    tipos: dados.types.map(function (item) {
      return item.type.name;
    }),
    capturado: false
  };
}

async function buscarNaAPI(caminho) {
  const resposta = await fetch(`${API_URL}${caminho}`);

  if (!resposta.ok) {
    throw new Error("Não foi possível encontrar o Pokémon.");
  }

  return resposta.json();
}

function salvarColecao() {
  localStorage.setItem(CHAVE_LOCAL, JSON.stringify(colecao));
}

function atualizarContador() {
  contadorTime.textContent = `${colecao.length} / ${LIMITE_TIME} Pokémon`;
}

function criarCard(pokemon, modo) {
  const card = document.createElement("article");
  card.classList.add("card");
  card.dataset.id = pokemon.id;

  if (pokemon.capturado) {
    card.classList.add("capturado");
  }

  const imagem = document.createElement("img");
  imagem.src = pokemon.imagem;
  imagem.alt = pokemon.nome;
  imagem.loading = "lazy";
  card.appendChild(imagem);

  const titulo = document.createElement("h3");
  titulo.textContent = pokemon.nome;
  card.appendChild(titulo);

  const numero = document.createElement("p");
  numero.textContent = `Nº ${String(pokemon.id).padStart(4, "0")}`;
  card.appendChild(numero);

  const tipos = document.createElement("div");
  tipos.classList.add("tipos");

  pokemon.tipos.forEach(function (tipo) {
    const etiqueta = document.createElement("span");
    etiqueta.classList.add("tipo");
    etiqueta.textContent = nomesTipos[tipo] || tipo;
    tipos.appendChild(etiqueta);
  });

  card.appendChild(tipos);

  if (modo === "colecao") {
    const status = document.createElement("p");
    status.classList.add("status-captura");
    status.textContent = pokemon.capturado
      ? "Capturado!"
      : "Não capturado";
    card.appendChild(status);

    const acoes = document.createElement("div");
    acoes.classList.add("acoes-card");

    const botaoCaptura = document.createElement("button");
    botaoCaptura.type = "button";
    botaoCaptura.classList.add("botao-card");
    botaoCaptura.dataset.acao = "capturar";
    botaoCaptura.textContent = pokemon.capturado
      ? "Marcar como não capturado"
      : "Marcar como capturado";

    const botaoRemover = document.createElement("button");
    botaoRemover.type = "button";
    botaoRemover.classList.add("botao-card", "botao-remover");
    botaoRemover.dataset.acao = "remover";
    botaoRemover.textContent = "Remover do time";

    acoes.appendChild(botaoCaptura);
    acoes.appendChild(botaoRemover);
    card.appendChild(acoes);
  } else {
    const jaExiste = colecao.some(function (item) {
      return item.id === pokemon.id;
    });

    const botaoAdicionar = document.createElement("button");
    botaoAdicionar.type = "button";
    botaoAdicionar.classList.add("botao-card");
    botaoAdicionar.dataset.acao = "adicionar";
    botaoAdicionar.textContent = jaExiste
      ? "Já está no time"
      : "Adicionar ao time";
    botaoAdicionar.disabled = jaExiste || colecao.length >= LIMITE_TIME;

    card.appendChild(botaoAdicionar);
  }

  return card;
}

function renderizarGeracao() {
  gridPokedex.replaceChildren();

  pokemonGeracao.forEach(function (pokemon) {
    gridPokedex.appendChild(criarCard(pokemon, "pokedex"));
  }
  );
}

function renderizarColecao() {
  gridColecao.replaceChildren();

  atualizarContador();

  if (colecao.length === 0) {
    const aviso = document.createElement("p");
    aviso.classList.add("vazio");
    aviso.textContent =
      "Seu time está vazio. Adicione até 6 Pokémon pela Pokédex.";
    gridColecao.appendChild(aviso);
    return;
  }

  colecao.forEach(function (pokemon) {
    gridColecao.appendChild(criarCard(pokemon, "colecao"));
  });
}

async function carregarGeracao() {
  const geracao = selecaoGeracao.value;
  const numeroRequisicao = ++requisicaoGeracao;

  pokemonGeracao = [];
  gridPokedex.replaceChildren();

  tituloGeracao.textContent = `Pokémon da ${geracao}ª geração`;

  mostrarMensagem(
    mensagemGeracao,
    "Carregando Pokémon da geração...",
    "sucesso"
  );

  try {
    const dadosGeracao = await buscarNaAPI(`generation/${geracao}`);
    const especies = dadosGeracao.pokemon_species;

    especies.sort(function (a, b) {
      const numeroA = Number(
        a.url.match(/\/pokemon-species\/(\d+)\//)[1]
      );

      const numeroB = Number(
        b.url.match(/\/pokemon-species\/(\d+)\//)[1]
      );

      return numeroA - numeroB;
    });

    const pokemonCarregados = [];

    for (let i = 0; i < especies.length; i += 20) {
      if (numeroRequisicao !== requisicaoGeracao) {
        return;
      }

      const grupo = especies.slice(i, i + 20);

      const resultados = await Promise.all(
        grupo.map(async function (especie) {
          try {
            const dadosPokemon = await buscarNaAPI(
              `pokemon/${especie.name}`
            );

            return criarObjetoPokemon(dadosPokemon);
          } catch (erro) {
            return null;
          }
        })
      );

      pokemonCarregados.push(
        ...resultados.filter(function (pokemon) {
          return pokemon !== null;
        })
      );
    }

    if (numeroRequisicao !== requisicaoGeracao) {
      return;
    }

    pokemonGeracao = pokemonCarregados;
    renderizarGeracao();

    mostrarMensagem(
      mensagemGeracao,
      `${pokemonGeracao.length} Pokémon carregados.`,
      "sucesso"
    );
  } catch (erro) {
    if (numeroRequisicao !== requisicaoGeracao) {
      return;
    }

    mostrarMensagem(
      mensagemGeracao,
      "Não foi possível carregar a geração. Verifique sua conexão.",
      "erro"
    );
  }
}

async function pesquisarPokemon() {
  const nome = pesquisaNome.value.trim();
  const numero = pesquisaNumero.value.trim();

  resultadoPesquisa.replaceChildren();
  pokemonPesquisado = null;

  if (nome === "" && numero === "") {
    mostrarMensagem(
      mensagemPesquisa,
      "Informe o nome ou o número de um Pokémon.",
      "erro"
    );
    return;
  }

  if (nome !== "" && numero !== "") {
    mostrarMensagem(
      mensagemPesquisa,
      "Preencha apenas o nome ou o número.",
      "erro"
    );
    return;
  }

  if (numero !== "") {
    const numeroConvertido = Number(numero);

    if (!Number.isInteger(numeroConvertido) || numeroConvertido < 1) {
      mostrarMensagem(
        mensagemPesquisa,
        "Informe um número inteiro maior que zero.",
        "erro"
      );
      return;
    }
  }

  mostrarMensagem(
    mensagemPesquisa,
    "Pesquisando Pokémon...",
    "sucesso"
  );

  try {
    const termo = nome !== "" ? nome.toLowerCase() : numero;

    const dados = await buscarNaAPI(
      `pokemon/${encodeURIComponent(termo)}`
    );

    const pokemon = criarObjetoPokemon(dados);
    pokemonPesquisado = pokemon;

    const card = criarCard(pokemon, "pesquisa");
    resultadoPesquisa.appendChild(card);

    mostrarMensagem(
      mensagemPesquisa,
      "Pokémon encontrado!",
      "sucesso"
    );
  } catch (erro) {
    mostrarMensagem(
      mensagemPesquisa,
      "Pokémon não encontrado. Confira o nome ou número.",
      "erro"
    );
  }
}

function adicionarPokemon(pokemon) {
  const jaExiste = colecao.some(function (item) {
    return item.id === pokemon.id;
  });

  if (jaExiste) {
    mostrarMensagem(
      mensagemColecao,
      "Esse Pokémon já está no seu time.",
      "erro"
    );
    return;
  }

  if (colecao.length >= LIMITE_TIME) {
    mostrarMensagem(
      mensagemColecao,
      "Seu time já possui 6 Pokémon. Remova um para adicionar outro.",
      "erro"
    );
    return;
  }

  const novoPokemon = {
    ...pokemon,
    capturado: false
  };

  colecao.push(novoPokemon);

  salvarColecao();
  renderizarColecao();
  renderizarGeracao();

  mostrarMensagem(
    mensagemColecao,
    `${pokemon.nome} foi adicionado ao seu time!`,
    "sucesso"
  );
}

function alterarCaptura(id) {
  const pokemon = colecao.find(function (item) {
    return item.id === id;
  });

  if (!pokemon) {
    return;
  }

  pokemon.capturado = !pokemon.capturado;

  salvarColecao();
  renderizarColecao();

  mostrarMensagem(
    mensagemColecao,
    pokemon.capturado
      ? `${pokemon.nome} foi marcado como capturado!`
      : `${pokemon.nome} foi marcado como não capturado.`,
    "sucesso"
  );
}

function removerPokemon(id) {
  const pokemon = colecao.find(function (item) {
    return item.id === id;
  });

  if (!pokemon) {
    return;
  }

  colecao = colecao.filter(function (item) {
    return item.id !== id;
  });

  salvarColecao();
  renderizarColecao();
  renderizarGeracao();

  mostrarMensagem(
    mensagemColecao,
    `${pokemon.nome} foi removido do seu time.`,
    "sucesso"
  );
}

function carregarColecao() {
  const dadosSalvos = localStorage.getItem(CHAVE_LOCAL);

  if (dadosSalvos !== null) {
    try {
      const dados = JSON.parse(dadosSalvos);

      if (!Array.isArray(dados)) {
        throw new Error("Dados inválidos.");
      }

      colecao = dados.slice(0, LIMITE_TIME);
    } catch (erro) {
      colecao = [];
      localStorage.removeItem(CHAVE_LOCAL);
    }
  }

  renderizarColecao();
}

formPesquisa.addEventListener("submit", function (evento) {
  evento.preventDefault();
  pesquisarPokemon();
});

formPesquisa.addEventListener("reset", function () {
  resultadoPesquisa.replaceChildren();
  pokemonPesquisado = null;
  mensagemPesquisa.textContent = "";
  mensagemPesquisa.className = "mensagem";
});

selecaoGeracao.addEventListener("change", function () {
  carregarGeracao();
});

gridPokedex.addEventListener("click", function (evento) {
  const botao = evento.target.closest("button[data-acao]");

  if (!botao || botao.dataset.acao !== "adicionar") {
    return;
  }

  const card = botao.closest(".card");
  const id = Number(card.dataset.id);

  const pokemon = pokemonGeracao.find(function (item) {
    return item.id === id;
  });

  if (pokemon) {
    adicionarPokemon(pokemon);
  }
});

resultadoPesquisa.addEventListener("click", function (evento) {
  const botao = evento.target.closest("button[data-acao]");

  if (!botao || botao.dataset.acao !== "adicionar") {
    return;
  }

  if (pokemonPesquisado !== null) {
    adicionarPokemon(pokemonPesquisado);

    resultadoPesquisa.replaceChildren();
    pokemonPesquisado = null;
  }
});

gridColecao.addEventListener("click", function (evento) {
  const botao = evento.target.closest("button[data-acao]");

  if (!botao) {
    return;
  }

  const card = botao.closest(".card");
  const id = Number(card.dataset.id);

  if (botao.dataset.acao === "capturar") {
    alterarCaptura(id);
  }

  if (botao.dataset.acao === "remover") {
    removerPokemon(id);
  }
});

carregarColecao();
carregarGeracao();