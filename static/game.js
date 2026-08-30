const MAX_TENTATIVAS = 3;

// ------------------------------------------------------------------
// COMPOSIÇÃO FIXA DA PARTIDA (Total: 10 Rounds)
// ------------------------------------------------------------------
const COMPOSICAO_PARTIDA = [
  { nivel: "facil",         quantidade: 4 },
  { nivel: "medio",         quantidade: 3 },
  { nivel: "dificil",       quantidade: 2 },
  { nivel: "impossivel",    quantidade: 1 },
];

// ------------------------------------------------------------------
// BÔNUS DE VELOCIDADE (tempo de reação)
// ------------------------------------------------------------------
function calcularBonusVelocidade(segundos) {
  if (segundos <= 1) return 40;
  if (segundos <= 2) return 20;
  if (segundos <= 3) return 10;
  if (segundos <= 4) return 5;
  if (segundos <= 5) return 2;
  return 0;
}

let descobertas = [];
let itemAtual = null;
let indicePistaAtual = 0;
let tentativasRestantes = MAX_TENTATIVAS;
let pontuacaoTotal = 0;
let sequencia = 0;
let rodadaAtual = 0;
let filaPartida = [];
let estadoPartida = 'esperando_inicio';
let inicioRodadaTimestamp = 0;
let intervaloCronometro = null;

// MEMÓRIA DA RUN: Evita repetições de animais na mesma partida
let descobertasUsadas = new Set();

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function construirFilaPartida() {
  const fila = [];
  
  for (const { nivel, quantidade } of COMPOSICAO_PARTIDA) {
    // Seleciona animais da dificuldade atual que AINDA NÃO foram usados na partida
    const pool = descobertas.filter(d => d.dificuldade === nivel && !descobertasUsadas.has(d.id));

    // Embaralha e seleciona a quantidade exata necessária para a rodada
    const selecionados = embaralhar(pool).slice(0, quantidade);
    
    // Adiciona os IDs selecionados na memória de bloqueio da partida atual
    selecionados.forEach(d => descobertasUsadas.add(d.id));
    
    // Adiciona os animais na fila principal
    fila.push(...selecionados);
  }
  
  return fila;
}

async function carregarJogo() {
  const botao = document.getElementById('btn-jogar');
  const seloContagem = document.getElementById('selo-contagem');
  const erroEl = document.getElementById('tela-inicial-erro');

  try {
    const resp = await fetch('/api/descobertas');
    if (!resp.ok) throw new Error(`status ${resp.status}`);
    descobertas = await resp.json();
    if (!Array.isArray(descobertas) || descobertas.length === 0) {
      throw new Error('lista de descobertas vazia');
    }
    configurarAtalhos();

    if (seloContagem) seloContagem.textContent = `🦴 ${descobertas.length} DESCOBERTAS`;
    if (botao) {
      botao.disabled = false;
      botao.innerHTML = '⛏️ Jogar';
    }
    if (erroEl) erroEl.classList.add('oculto');
  } catch (erro) {
    console.error('Falha ao carregar o jogo:', erro);
    if (seloContagem) seloContagem.textContent = '⚠️ indisponível';
    if (botao) {
      botao.disabled = true;
      botao.innerHTML = 'não foi possível carregar';
    }
    if (erroEl) {
      erroEl.textContent = 'Não conseguimos escavar os dados agora. Verifique o servidor e recarregue a página.';
      erroEl.classList.remove('oculto');
    }
  }
}

function configurarAtalhos() {
  document.getElementById('resposta-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      validarResposta();
    }
  });
}

function iniciarNovaPartida() {
  // NOVA REGRA: Limpa a memória de repetição sempre que uma nova partida começa
  descobertasUsadas.clear(); 
  
  filaPartida = construirFilaPartida();
  rodadaAtual = 0;
  pontuacaoTotal = 0;
  estadoPartida = 'jogando';
  atualizarPlacar();
  proximaRodada();
}

function proximaRodada() {
  if (rodadaAtual >= filaPartida.length) {
    iniciarNovaPartida();
    return;
  }

  itemAtual = filaPartida[rodadaAtual];
  rodadaAtual++;
  indicePistaAtual = 0;
  tentativasRestantes = MAX_TENTATIVAS;

  document.getElementById('descoberta-titulo').innerText = `Descoberta #${itemAtual.id}`;
  document.getElementById('rodada-num').innerText = `#${String(rodadaAtual).padStart(2, '0')}/${filaPartida.length}`;
  document.getElementById('pistas-container').innerHTML = '';
  document.getElementById('resposta-input').value = '';
  document.getElementById('resposta-input').disabled = false;
  document.getElementById('tentativas').innerText = tentativasRestantes;
  atualizarPontosTentativa();

  document.getElementById('feedback').className = 'oculto';
  document.getElementById('btn-proxima').classList.add('oculto');
  document.getElementById('btn-proxima').innerText = "próxima escavação →";

  document.getElementById('btn-confirmar').classList.remove('oculto');
  document.getElementById('btn-revelar').classList.remove('oculto');

  revelarProximaPista();
  iniciarCronometroRodada();
  document.getElementById('resposta-input').focus();
}

function revelarProximaPista() {
  if (indicePistaAtual < itemAtual.pistas.length) {
    const container = document.getElementById('pistas-container');
    const p = document.createElement('div');
    p.className = 'pista';
    p.innerHTML = `<span class="pista-numero">camada ${indicePistaAtual + 1}</span>${itemAtual.pistas[indicePistaAtual]}`;
    container.appendChild(p);
    indicePistaAtual++;
  }
  if (indicePistaAtual >= itemAtual.pistas.length) {
    document.getElementById('btn-revelar').classList.add('oculto');
  }
}

// ------------------------------------------------------------------
// Cronômetro de reação (pro bônus de velocidade)
// ------------------------------------------------------------------
function iniciarCronometroRodada() {
  inicioRodadaTimestamp = performance.now();
  clearInterval(intervaloCronometro);
  const el = document.getElementById('cronometro-valor');
  if (!el) return;
  el.textContent = '0.0s';
  intervaloCronometro = setInterval(() => {
    const decorridos = (performance.now() - inicioRodadaTimestamp) / 1000;
    el.textContent = decorridos.toFixed(1) + 's';
  }, 100);
}

function pararCronometro() {
  clearInterval(intervaloCronometro);
}

function validarResposta() {
  const inputEl = document.getElementById('resposta-input');
  if (inputEl.disabled) return;

  const entrada = inputEl.value.trim().toLowerCase();
  if (!entrada) return;

  const normalizar = str => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const acertou = itemAtual.respostas_aceitas.some(r => normalizar(r) === normalizar(entrada));

  if (acertou) {
    pararCronometro();
    const tempoDecorridoSegundos = (performance.now() - inicioRodadaTimestamp) / 1000;

    const pontosBase = Math.max(20, 100 - (indicePistaAtual - 1) * 20);
    const elegivelBonus = indicePistaAtual <= 2 && tempoDecorridoSegundos <= 5;
    const bonusVelocidade = elegivelBonus ? calcularBonusVelocidade(tempoDecorridoSegundos) : 0;
    const pontosGanhos = pontosBase + bonusVelocidade;

    pontuacaoTotal += pontosGanhos;

    let mensagem = `🎉 ACERTOU! +${pontosBase} pontos`;
    if (bonusVelocidade > 0) {
      mensagem += ` (+${bonusVelocidade} bônus de velocidade ⚡ em ${tempoDecorridoSegundos.toFixed(1)}s)`;
    }
    mensagem += `\n\n💡 Curiosidade: ${itemAtual.curiosidade}`;

    const partidaCompleta = rodadaAtual >= filaPartida.length;
    if (partidaCompleta) {
      sequencia++;
      estadoPartida = 'vencida';
      mensagem = `🏆 PARTIDA VENCIDA! Sequência: ${sequencia}\n\n${mensagem}`;
    }

    atualizarPlacar();
    finalizarRodada(true, mensagem);

    if (partidaCompleta) {
      document.getElementById('btn-proxima').innerText = "Nova Partida 🔄";
    }
  } else {
    tentativasRestantes--;
    document.getElementById('tentativas').innerText = tentativasRestantes;
    atualizarPontosTentativa();

    if (tentativasRestantes <= 0) {
      pararCronometro();
      sequencia = 0;
      estadoPartida = 'perdida';
      atualizarPlacar();
      finalizarRodada(false, `💀 FIM DE JOGO!\nSuas chances acabaram. A resposta era: ${itemAtual.nome}`);
      document.getElementById('btn-proxima').innerText = "Jogar Novamente 🔄";
    } else {
      mostrarAvisoTentativa();
    }
  }
}

function finalizarRodada(vitoria, mensagem) {
  const feedback = document.getElementById('feedback');
  feedback.innerText = mensagem;
  feedback.className = vitoria ? 'acerto' : 'erro';

  document.getElementById('resposta-input').disabled = true;
  document.getElementById('btn-confirmar').classList.add('oculto');
  document.getElementById('btn-revelar').classList.add('oculto');
  document.getElementById('btn-proxima').classList.remove('oculto');
  document.getElementById('btn-proxima').focus();
}

let avisoTimeout = null;
function mostrarAvisoTentativa() {
  const input = document.getElementById('resposta-input');
  input.classList.add('input-erro');
  clearTimeout(avisoTimeout);
  avisoTimeout = setTimeout(() => input.classList.remove('input-erro'), 900);
}

function atualizarPontosTentativa() {
  const container = document.getElementById('tentativas-pontos');
  if (!container) return;

  container.innerHTML = '';

  for (let i = 0; i < MAX_TENTATIVAS; i++) {
    const ponto = document.createElement('span');
    ponto.className = i < tentativasRestantes
      ? 'ponto-tentativa ativo'
      : 'ponto-tentativa gasto';
    ponto.innerText = '❤️'; 
    container.appendChild(ponto);
  }
}

function atualizarPlacar() {
  const pontuacaoEl = document.getElementById('pontuacao');
  const sequenciaEl = document.getElementById('sequencia');

  if (pontuacaoEl) pontuacaoEl.innerText = pontuacaoTotal;
  if (sequenciaEl) sequenciaEl.innerText = sequencia;
}

// ------------------------------------------------------------------
// EVENT LISTENERS E INICIALIZAÇÃO
// ------------------------------------------------------------------

document.getElementById('btn-jogar').addEventListener('click', () => {
  if (descobertas.length === 0) return;

  const telaInicial = document.getElementById('tela-inicial');
  const areaJogo = document.getElementById('area-jogo');

  telaInicial.classList.add('tela-saindo');
  setTimeout(() => {
    telaInicial.classList.add('oculto');
    areaJogo.classList.remove('oculto');
    requestAnimationFrame(() => areaJogo.classList.add('tela-visivel'));
  }, 220);

  iniciarNovaPartida();
});

document.getElementById('btn-revelar').addEventListener('click', () => {
  if (!itemAtual) return;
  revelarProximaPista();
});

document.getElementById('btn-confirmar').addEventListener('click', () => {
  validarResposta();
});

document.getElementById('btn-proxima').addEventListener('click', () => {
  if (estadoPartida !== 'jogando') {
    iniciarNovaPartida();
  } else {
    proximaRodada();
  }
});

document.addEventListener('DOMContentLoaded', () => {
  carregarJogo();
});