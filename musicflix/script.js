const paginaHtml = document.documentElement;

const estaNaPaginaInicial = paginaHtml.dataset.pagina === "inicio";

const parametros = new URLSearchParams(window.location.search);
const querTrocarPerfil = parametros.has("trocar-perfil");

const abertoSemServidor = window.location.protocol === "file:";
if (abertoSemServidor) {
    paginaHtml.classList.add("aberto-sem-servidor");
}

if (estaNaPaginaInicial && (lerMemoria("sessao", "perfil") === null || querTrocarPerfil)) {
    paginaHtml.classList.add("mostrar-perfis");
}

document.addEventListener("DOMContentLoaded", function () {
    aplicarPerfil(lerMemoria("sessao", "perfil"));
    montarCatalogo();
    configurarTelaDePerfis();
    configurarCabecalho();
    configurarSomDoTrailer();
    configurarMinhaLista();
    configurarBusca();
    configurarFileiras();

    if (!paginaHtml.classList.contains("mostrar-perfis")) {
        iniciarBanner();
    }
});

function lerMemoria(tipo, chave) {
    try {
        const memoria = tipo === "sessao" ? sessionStorage : localStorage;
        return JSON.parse(memoria.getItem(chave));
    } catch (erro) {
        return null;
    }
}

function salvarMemoria(tipo, chave, valor) {
    try {
        const memoria = tipo === "sessao" ? sessionStorage : localStorage;
        memoria.setItem(chave, JSON.stringify(valor));
    } catch (erro) {
    }
}

function codigoDoEndereco(endereco) {
    const resultado = endereco.match(/detalhe-(.+?)\.html/);
    if (resultado === null) {
        return null;
    }
    return resultado[1];
}

function codigoDoCard(card) {
    const link = card.querySelector(".card-link");
    if (link === null) {
        return null;
    }
    return codigoDoEndereco(link.getAttribute("href"));
}

function normalizar(texto) {
    return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function comandoTrailer(comando) {
    const video = document.querySelector(".video-fundo");
    if (video === null || video.contentWindow === null) {
        return;
    }
    const mensagem = JSON.stringify({ event: "command", func: comando, args: [] });
    video.contentWindow.postMessage(mensagem, "*");
}

function configurarTelaDePerfis() {
    const tela = document.querySelector(".perfis");
    if (tela === null) {
        return;
    }
    const somTudum = document.querySelector("#tudum");
    const botoesDePerfil = document.querySelectorAll(".perfil-opcao");

    botoesDePerfil.forEach(function (botao) {
        botao.addEventListener("click", function () {

            const perfil = {
                nome: botao.dataset.nome,
                foto: botao.querySelector("img").getAttribute("src")
            };

            salvarMemoria("sessao", "perfil", perfil);
            aplicarPerfil(perfil);

            if (somTudum !== null) {
                somTudum.currentTime = 0;
                somTudum.play().catch(function () {
                });
            }

            tela.classList.add("saindo");

            setTimeout(function () {
                paginaHtml.classList.remove("mostrar-perfis");
                tela.classList.remove("saindo");
                iniciarBanner();

                if (querTrocarPerfil) {
                    try {
                        history.replaceState(null, "", window.location.pathname);
                    } catch (erro) {
                    }
                }
            }, 600);
        });
    });
}

function aplicarPerfil(perfil) {
    if (perfil === null) {
        return;
    }

    document.querySelectorAll(".nome-perfil").forEach(function (elemento) {
        elemento.textContent = perfil.nome;
    });

    document.querySelectorAll(".foto-perfil").forEach(function (imagem) {
        imagem.src = perfil.foto;
    });
}

function configurarCabecalho() {
    const cabecalho = document.querySelector(".cabecalho");
    if (cabecalho === null) {
        return;
    }

    function verificarRolagem() {
        if (window.scrollY > 50) {
            cabecalho.classList.add("rolou");
        } else {
            cabecalho.classList.remove("rolou");
        }
    }

    window.addEventListener("scroll", verificarRolagem);
    verificarRolagem();
}

function configurarSomDoTrailer() {
    const botao = document.querySelector(".botao-som");

    if (botao === null) {
        return;
    }

    const icone = botao.querySelector(".material-symbols-outlined");
    let somLigado = false;

    botao.addEventListener("click", function () {
        somLigado = !somLigado;

        if (somLigado) {
            comandoTrailer("unMute");
            comandoTrailer("playVideo");
            icone.textContent = "volume_up";
            botao.setAttribute("aria-label", "Desligar o som do trailer");
            botao.title = "Desligar som";
        } else {
            comandoTrailer("mute");
            icone.textContent = "volume_off";
            botao.setAttribute("aria-label", "Ligar o som do trailer");
            botao.title = "Ligar som";
        }
    });
}

let bannerIniciado = false;

function iniciarBanner() {
    const destaque = document.querySelector(".destaque");
    if (destaque === null || bannerIniciado || abertoSemServidor || window.innerWidth <= 800) {
        return;
    }

    bannerIniciado = true;
    setTimeout(function () {
        destaque.classList.add("video-tocando");
    }, 7000);
}

const catalogo = {};

function montarCatalogo() {
    document.querySelectorAll(".catalogo .card").forEach(function (card) {
        const codigo = codigoDoCard(card);
        if (codigo !== null && catalogo[codigo] === undefined) {
            catalogo[codigo] = card.cloneNode(true);
        }
    });
}

function lerLista(nome) {
    const lista = lerMemoria("local", nome);
    return Array.isArray(lista) ? lista : [];
}

function marcarNaLista(nome, codigo, marcado) {
    let lista = lerLista(nome);

    lista = lista.filter(function (item) {
        return item !== codigo;
    });

    if (marcado) {
        lista.unshift(codigo);
    }

    salvarMemoria("local", nome, lista);
    return marcado;
}

function configurarMinhaLista() {

    if (lerMemoria("local", "minhaLista") === null) {
        const listaInicial = [];

        document.querySelectorAll("#minha-lista .card").forEach(function (card) {
            listaInicial.push(codigoDoCard(card));
        });
        salvarMemoria("local", "minhaLista", listaInicial);
    }

    desenharMinhaLista();
    atualizarBotoesDosCards();

    document.addEventListener("click", function (evento) {

        const botaoLista = evento.target.closest(".botao-lista");
        const botaoGostei = evento.target.closest(".botao-gostei");

        if (botaoLista !== null) {
            const codigo = codigoDoCard(botaoLista.closest(".card"));
            const vaiMarcar = !lerLista("minhaLista").includes(codigo);
            marcarNaLista("minhaLista", codigo, vaiMarcar);
            mostrarAviso(vaiMarcar ? "Adicionado à Minha Lista" : "Removido da Minha Lista",
                vaiMarcar ? "check_circle" : "remove_circle");
            desenharMinhaLista();
            atualizarBotoesDosCards();
        }

        if (botaoGostei !== null) {
            const codigo = codigoDoCard(botaoGostei.closest(".card"));
            const vaiMarcar = !lerLista("gostei").includes(codigo);
            marcarNaLista("gostei", codigo, vaiMarcar);
            if (vaiMarcar) {
                mostrarAviso("Que bom que você gostou!", "thumb_up");
            }
            atualizarBotoesDosCards();
        }
    });

    const codigoDaPagina = codigoDoEndereco(window.location.pathname);
    ligarCaixinha("#marcar-lista", "minhaLista", codigoDaPagina, "Adicionado à Minha lista", "Removido da Minha lista");
    ligarCaixinha("#marcar-gostei", "gostei", codigoDaPagina, "Que bom que você gostou", "");
}

function ligarCaixinha(seletor, nomeDaLista, codigo, textoMarcou, textoDesmarcou) {
    const caixinha = document.querySelector(seletor);

    if (caixinha === null || codigo === null) {
        return;
    }

    caixinha.checked = lerLista(nomeDaLista).includes(codigo);

    caixinha.addEventListener("change", function () {
        marcarNaLista(nomeDaLista, codigo, caixinha.checked);
        const texto = caixinha.checked ? textoMarcou : textoDesmarcou;
        if (texto !== "") {
            mostrarAviso(texto, caixinha.checked ? "check_circle" : "remove_circle");
        }
    });
}

function desenharMinhaLista() {
    const secao = document.querySelector("#minha-lista");

    if (secao === null) {
        return;
    }

    const trilho = secao.querySelector(".fileira-cards");
    trilho.innerHTML = "";

    lerLista("minhaLista").forEach(function (codigo) {
        if (catalogo[codigo] !== undefined) {
            trilho.appendChild(catalogo[codigo].cloneNode(true));
        }
    });

    secao.classList.toggle("vazia", trilho.children.length === 0);
}

function atualizarBotoesDosCards() {
    const minhaLista = lerLista("minhaLista");
    const gostei = lerLista("gostei");

    document.querySelectorAll(".card").forEach(function (card) {
        const codigo = codigoDoCard(card);
        const botaoLista = card.querySelector(".botao-lista");
        const botaoGostei = card.querySelector(".botao-gostei");

        if (botaoLista !== null) {
            const estaNaLista = minhaLista.includes(codigo);
            botaoLista.classList.toggle("ativo", estaNaLista);
            botaoLista.querySelector(".material-symbols-outlined").textContent = estaNaLista ? "check" : "add";
            botaoLista.title = estaNaLista ? "Remover da Minha Lista" : "Adicionar à Minha lista";
        }
        if (botaoGostei !== null) {
            botaoGostei.classList.toggle("ativo", gostei.includes(codigo));
        }
    });
}

function configurarBusca() {
    const formulario = document.querySelector(".busca");
    const campo = document.querySelector(".busca-campo");

    if (formulario === null || campo === null) {
        return;
    }

    document.addEventListener("keydown", function (evento) {
        const digitando = ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName);
        if (evento.key === "/" && !digitando) {
            evento.preventDefault();
            campo.focus();
        }
    });

    const resultados = document.querySelector(".resultados");

    if (resultados === null) {
        return;
    }

    formulario.addEventListener("submit", function (evento) {
        evento.preventDefault();
        buscar(campo.value);
    });

    campo.addEventListener("keydown", function (evento) {
        if (evento.key === "Escape") {
            limparBusca();
            campo.blur();
        }
    });

    resultados.querySelector(".resultados-limpar").addEventListener("click", limparBusca);

    document.addEventListener("click", function (evento) {
        const link = evento.target.closest('[href*="?busca="]');
        if (link === null) {
            return;
        }
        evento.preventDefault();
        const termo = new URL(link.href).searchParams.get("busca");
        campo.value = termo;
        buscar(termo);
    });

    window.addEventListener("hashchange", limparBusca);

    const termoDoEndereco = parametros.get("busca");
    if (termoDoEndereco) {
        campo.value = termoDoEndereco;
        buscar(termoDoEndereco);
    }
}

function buscar(texto) {
    const termo = normalizar(texto.trim());
    const resultados = document.querySelector(".resultados");
    const grade = resultados.querySelector(".resultados-grade");
    const titulo = resultados.querySelector(".resultados-titulo");

    if (termo === "") {
        sairDaBusca();
        return;
    }

    if (!paginaHtml.classList.contains("buscando")) {
        paginaHtml.classList.add("buscando");
        comandoTrailer("pauseVideo");
        window.scrollTo(0, 0);
    }

    grade.innerHTML = "";
    let encontrados = 0;

    Object.keys(catalogo).forEach(function (codigo) {
        const card = catalogo[codigo];

        if (textoParaBusca(card).includes(termo)) {
            grade.appendChild(card.cloneNode(true));
            encontrados = encontrados + 1;
        }
    });

    const palavra = encontrados === 1 ? "título" : "títulos";
    titulo.textContent = "Resultados para: " + texto.trim() + " (" + encontrados + " " + palavra + ")";

    resultados.classList.toggle("sem-resultados", encontrados === 0);
    atualizarBotoesDosCards();
}

function textoParaBusca(card) {
    const partes = [card.querySelector("img").alt];
    card.querySelectorAll(".card-dados, .card-generos").forEach(function (parte) {
        partes.push(parte.textContent);
    });
    return normalizar(partes.join(" "));
}

function sairDaBusca() {
    if (paginaHtml.classList.contains("buscando")) {
        paginaHtml.classList.remove("buscando");
        comandoTrailer("playVideo");
    }
}

function limparBusca() {
    const campo = document.querySelector(".busca-campo");
    if (campo !== null) {
        campo.value = "";
    }
    sairDaBusca();

    if (parametros.has("busca")) {
        try {
            history.replaceState(null, "", window.location.pathname + window.location.hash);
        } catch (erro) {
        }
    }
}

function configurarFileiras() {

    const temSetasDoCss = window.CSS !== undefined && CSS.supports("selector(::scroll-button(*))");

    document.querySelectorAll(".fileira").forEach(function (fileira) {
        const trilho = fileira.querySelector(".fileira-cards");
        const titulo = fileira.querySelector(".fileira-titulo");

        if (trilho === null || titulo === null) {
            return;
        }

        if (trilho.querySelector(".card") !== null || fileira.id === "minha-lista") {
            criarBotaoVerTudo(fileira, titulo);
        }

        if (!temSetasDoCss) {
            criarSetas(fileira, trilho);
        }
    });
}

function criarBotaoVerTudo(fileira, titulo) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "ver-tudo";
    botao.innerHTML = 'Ver tudo <span class="material-symbols-outlined">chevron_right</span>';
    titulo.appendChild(botao);

    botao.addEventListener("click", function () {

        const abriu = fileira.classList.toggle("expandida");
        botao.innerHTML = abriu
            ? 'Ver menos <span class="material-symbols-outlined">expand_less</span>'
            : 'Ver tudo <span class="material-symbols-outlined">chevron_right</span>';
    });
}

function criarSetas(fileira, trilho) {
    const anterior = document.createElement("button");
    const proximo = document.createElement("button");

    anterior.className = "seta-fileira seta-anterior";
    proximo.className = "seta-fileira seta-proximo";
    anterior.setAttribute("aria-label", "Anterior");
    proximo.setAttribute("aria-label", "Próximo");
    anterior.innerHTML = '<span class="material-symbols-outlined">chevron_left</span>';
    proximo.innerHTML = '<span class="material-symbols-outlined">chevron_right</span>';

    fileira.appendChild(anterior);
    fileira.appendChild(proximo);

    anterior.addEventListener("click", function () {
        trilho.scrollBy({ left: -trilho.clientWidth * 0.85, behavior: "smooth" });
    });
    proximo.addEventListener("click", function () {
        trilho.scrollBy({ left: trilho.clientWidth * 0.85, behavior: "smooth" });
    });

    function atualizarSetas() {
        anterior.disabled = trilho.scrollLeft <= 5;
        proximo.disabled = trilho.scrollLeft + trilho.clientWidth >= trilho.scrollWidth - 5;
    }

    trilho.addEventListener("scroll", atualizarSetas);
    window.addEventListener("resize", atualizarSetas);
    atualizarSetas();
}

let temporizadorDoAviso = null;

function mostrarAviso(texto, icone) {
    let aviso = document.querySelector(".aviso-rapido");

    if (aviso === null) {
        aviso = document.createElement("div");
        aviso.className = "aviso-rapido";
        aviso.setAttribute("role", "status");
        document.body.appendChild(aviso);
    }

    aviso.innerHTML = '<span class="material-symbols-outlined icone-cheio"></span><span></span>';
    aviso.children[0].textContent = icone;
    aviso.children[1].textContent = texto;
    aviso.classList.add("visivel");

    clearTimeout(temporizadorDoAviso);
    temporizadorDoAviso = setTimeout(function () {
        aviso.classList.remove("visivel");
    }, 2200);
}

function avisarSobreLiveServer() {
    if (!abertoSemServidor) {
        return;
    }

    const aviso = document.createElement("div");
    aviso.className = "aviso-servidor";
    aviso.innerHTML =
        '<span class="material-symbols-outlined">info</span>' +
        "<p><strong>Os trailers precisam do Live Server</strong>" +
        "No VS Code, clique com o botão direito no index.html e escolha " +
        "&quot;Open with Live Server&quot;.</p>" +
        '<button type="button" aria-label="Fechar aviso">' +
        '<span class="material-symbols-outlined">close</span></button>';

    document.body.appendChild(aviso);

    aviso.querySelector("button").addEventListener("click", function () {
        aviso.remove();
    });
}