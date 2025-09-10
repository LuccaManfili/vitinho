// Lista de mesas
const nomesMesas = ["SeSaGi","Pinheiro","Moita","GF0","GF1","GF2","VD1","VD2","Pinguela","Ponte","GF3","GF4","Gf5","GFT1","GFT2","PITANGA","Rampa","Meio","Dez","Estrela 1","Estrela 2","Big1","Big2","Big3","Gabidu","VD3","VD4","VD5","Manga","Tônia","Nando"];

// Estado das mesas
let statusMesas = JSON.parse(localStorage.getItem("statusMesas")) || {};
if (Object.keys(statusMesas).length !== nomesMesas.length) {
  statusMesas = {};
  nomesMesas.forEach((nome, i) => {
    statusMesas[i] = { nome, status: "livre", produtos: [], total: 0.00 };
  });
  localStorage.setItem("statusMesas", JSON.stringify(statusMesas));
}
let historicoVendas = JSON.parse(localStorage.getItem("historicoVendas")) || [];

// Salvar dados no localStorage
function salvarDados() {
  localStorage.setItem("statusMesas", JSON.stringify(statusMesas));
  localStorage.setItem("historicoVendas", JSON.stringify(historicoVendas));
}

// Renderizar mesas
function renderizarMesas() {
  document.querySelectorAll("button.mesa").forEach(btn => {
    const id = btn.dataset.id;
    const mesa = statusMesas[id];
    btn.classList.remove("livre", "ocupada", "reservada");
    btn.classList.add(mesa.status);
    btn.onclick = () => abrirMesa(id);
  });
}

// Adicionar produto
function adicionarProdutoNaMesa(mesa, produtoSelecionado) {
  if (!cardapio[produtoSelecionado]) {
    alert("Selecione um produto válido!");
    return;
  }
  const existente = statusMesas[mesa].produtos.find(p => p.nome === produtoSelecionado);
  if (existente) existente.qtd += 1;
  else statusMesas[mesa].produtos.push({ nome: produtoSelecionado, qtd: 1 });

  statusMesas[mesa].status = "ocupada";
  salvarDados();
  abrirMesa(mesa);
  renderizarMesas();
}

// Abrir mesa (modal)
function abrirMesa(mesa) {
  const form = document.getElementById("form-produto");
  const overlay = document.getElementById("overlay");
  const statusSelect = document.getElementById("status");
  const inputProduto = document.getElementById("produto-input");
  const listaSug = document.getElementById("sugestoes");
  const histProd = document.getElementById("historico-produtos");

  form.style.display = "block";
  overlay.style.display = "block";
  overlay.onclick = () => { form.style.display = "none"; overlay.style.display = "none"; };

  document.getElementById("titulo-mesa").textContent = statusMesas[mesa].nome;

  statusSelect.innerHTML = `
    <option value="livre">Livre</option>
    <option value="ocupada">Ocupada</option>
    <option value="reservada">Reservada</option>
  `;
  statusSelect.value = statusMesas[mesa].status;
  statusSelect.onchange = () => { statusMesas[mesa].status = statusSelect.value; salvarDados(); renderizarMesas(); };

  inputProduto.value = "";
  listaSug.innerHTML = "";
  listaSug.style.display = "none";

  // 👉 suporte para setas ↑ ↓
  let selectedIndex = -1;

  inputProduto.oninput = () => {
    const termo = inputProduto.value.toLowerCase();
    listaSug.innerHTML = "";
    selectedIndex = -1; // reset seleção
    if (termo.length > 0) {
      const matches = Object.keys(cardapio).filter(prod => prod.toLowerCase().includes(termo));
      matches.forEach((produto, i) => {
        const li = document.createElement("li");
        li.textContent = produto;
        li.dataset.index = i;
        li.onclick = () => {
          adicionarProdutoNaMesa(mesa, produto);
          inputProduto.value = "";
          listaSug.style.display = "none";
        };
        listaSug.appendChild(li);
      });
      listaSug.style.display = matches.length ? "block" : "none";
    } else {
      listaSug.style.display = "none";
    }
  };

  inputProduto.onkeydown = e => {
    const items = listaSug.querySelectorAll("li");

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (items.length > 0) {
        selectedIndex = (selectedIndex + 1) % items.length;
        items.forEach(li => li.classList.remove("highlight"));
        items[selectedIndex].classList.add("highlight");
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (items.length > 0) {
        selectedIndex = (selectedIndex - 1 + items.length) % items.length;
        items.forEach(li => li.classList.remove("highlight"));
        items[selectedIndex].classList.add("highlight");
      }
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (selectedIndex >= 0 && items[selectedIndex]) {
        adicionarProdutoNaMesa(mesa, items[selectedIndex].textContent);
        inputProduto.value = "";
        listaSug.style.display = "none";
      } else if (cardapio[inputProduto.value]) {
        adicionarProdutoNaMesa(mesa, inputProduto.value);
        inputProduto.value = "";
      }
    }
  };

  histProd.innerHTML = "";
  statusMesas[mesa].produtos.forEach((item, idx) => {
    const price = cardapio[item.nome] || 0;
    const totalItem = price * item.qtd;
    const li = document.createElement("li");
    li.innerHTML = `${item.nome} - ${item.qtd} × R$ ${price.toFixed(2)} = R$ ${totalItem.toFixed(2)}
      <button onclick="alterarQtd(${mesa}, ${idx}, 1)">+</button>
      <button onclick="alterarQtd(${mesa}, ${idx}, -1)">-</button>`;
    histProd.appendChild(li);
  });

  const total = calcularTotalMesa(mesa);
  const taxa = total * 0.10;
  const totalComTaxa = total + taxa;
  document.getElementById("total").textContent = total.toFixed(2);
  document.getElementById("taxa").textContent = taxa.toFixed(2);
  document.getElementById("total-com-taxa").textContent = totalComTaxa.toFixed(2);

  document.getElementById("adicionar-produto").onclick = () => {
    adicionarProdutoNaMesa(mesa, inputProduto.value);
    inputProduto.value = "";
  };

  document.getElementById("fechar-conta").onclick = () => {
    if (statusMesas[mesa].produtos.length > 0) {
      const total = calcularTotalMesa(mesa);
      const taxa = total * 0.10;
      const valorFinal = document.getElementById("incluir10").checked ? total + taxa : total;
      const comTaxa = document.getElementById("incluir10").checked;
      historicoVendas.push({
        mesa: statusMesas[mesa].nome,
        produtos: [...statusMesas[mesa].produtos],
        total: valorFinal,
        comTaxa,
        data: new Date().toLocaleString()
      });
    }
    statusMesas[mesa].produtos = [];
    statusMesas[mesa].total = 0.00;
    statusMesas[mesa].status = "livre";
    salvarDados();
    form.style.display = "none";
    overlay.style.display = "none";
    renderizarMesas();
    mostrarHistorico();
  };

  document.getElementById("fechar-produto").onclick = () => {
    form.style.display = "none";
    overlay.style.display = "none";
  };
}

function alterarQtd(mesa, index, delta) {
  const item = statusMesas[mesa].produtos[index];
  if (!item) return;
  item.qtd += delta;
  if (item.qtd <= 0) statusMesas[mesa].produtos.splice(index, 1);
  salvarDados();
  abrirMesa(mesa);
}

function calcularTotalMesa(mesa) {
  return statusMesas[mesa].total = statusMesas[mesa].produtos.reduce((soma, i) => {
    return soma + (cardapio[i.nome] || 0) * i.qtd;
  }, 0);
}

function mostrarMesas() {
  document.getElementById("tabela-mesas").style.display = "table";
  document.getElementById("form-produto").style.display = "none";
  document.getElementById("overlay").style.display = "none";
  document.getElementById("historico").style.display = "none";
  renderizarMesas();
  ativarAba(0);
}

function mostrarHistorico() {
  document.getElementById("tabela-mesas").style.display = "none";
  document.getElementById("form-produto").style.display = "none";
  document.getElementById("overlay").style.display = "none";
  document.getElementById("historico").style.display = "block";

  const listaHistorico = document.getElementById("lista-historico");
  listaHistorico.innerHTML = "";
  let totalFaturado = 0;

  historicoVendas.forEach((venda, index) => {
    const li = document.createElement("li");
    const taxaInfo = venda.comTaxa ? " (com 10%)" : " (sem 10%)";
    const produtosLista = venda.produtos.map(p => `${p.nome} (${p.qtd}x)`).join(", ");
    li.innerHTML = `
      <strong>${venda.mesa}</strong> - R$ ${venda.total.toFixed(2)} ${taxaInfo}<br>
      <small>${venda.data}</small><br>
      <em>${produtosLista}</em><br>
      <button onclick="retornarVenda(${index})">🔄 Retornar</button>
      <button onclick="excluirVenda(${index})">❌ Excluir</button>
    `;
    listaHistorico.appendChild(li);
    totalFaturado += venda.total;
  });

  document.getElementById("total-faturado").textContent = totalFaturado.toFixed(2);

  // Botão de exportar
  const btnExportar = document.createElement("button");
  btnExportar.textContent = "⬆ Exportar para Google Sheets";
  btnExportar.onclick = exportarVendas;
  listaHistorico.appendChild(btnExportar);

  ativarAba(1);
}

function ativarAba(index) {
  document.querySelectorAll(".tab").forEach((tab, i) => tab.classList.toggle("active", i === index));
}

function retornarVenda(index) {
  const venda = historicoVendas[index];
  const mesaId = Object.keys(statusMesas).find(id => statusMesas[id].nome === venda.mesa);
  if (mesaId !== undefined) {
    statusMesas[mesaId].produtos = [...venda.produtos];
    statusMesas[mesaId].total = calcularTotalMesa(mesaId);
    statusMesas[mesaId].status = "ocupada";
    historicoVendas.splice(index, 1);
    salvarDados();
    mostrarHistorico();
    renderizarMesas();
    alert(`Venda retornada para a mesa ${venda.mesa}`);
  }
}

function excluirVenda(index) {
  if (confirm("Tem certeza que deseja excluir esta venda do histórico?")) {
    historicoVendas.splice(index, 1);
    salvarDados();
    mostrarHistorico();
  }
}

// 🔗 Exportar em lote
function exportarVendas() {
  if (historicoVendas.length === 0) {
    alert("Não há vendas para exportar.");
    return;
  }

  fetch("https://script.google.com/macros/s/AKfycbxcPwnNRqBDG_DahDnpoL6ETwSVT5kgOvzwDi9hTEB_905LBpBtdgp_CllC8tkxeVeFDw/exec", {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(historicoVendas)
  })
  .then(r => r.json())
  .then(response => {
    if (response.status === "success") {
      alert("Exportação concluída com sucesso!");
    } else {
      alert("Erro na exportação: " + response.message);
    }
  })
  .catch(err => {
    console.error("Erro ao exportar:", err);
    alert("Erro ao exportar. Veja console.");
  });
}

// Cardápio (completo)
const cardapio = {
  "BAT. CARNE COZIDA": 58.00,
  "BATATA COM QUEIJO": 26.00,
  "BATATA PALITO": 23.00,
  "BAT. COSTELINHA": 50.00,
  "BAT. LINGUIÇA": 48.50,
  "BAT. TORRESMO": 50.00,
  "FILÉ ACEBOLADO": 75.20,
  "FILÉ COM FRITAS": 98.00,
  "FILÉ COM MANDIOCA": 97.00,
  "FRANGO À PASSARINHO": 33.60,
  "LINGUIÇA": 25.50,
  "MANDIOCA COM CARNE COZIDA": 57.50,
  "MADIOCA COM COSTELINHA": 49.50,
  "MANDIOCA COM LINGUIÇA": 48.00,
  "MANDIOCA COM QUEIJO": 25.50,
  "MANDIOCA COM TORRESMO": 49.50,
  "MANDIOCA COM BATATA": 45.50,
  "TORRESMO(pururuca)": 27.00,
  "MANDIOCA COM LINGUIÇA E TORRESMO": 75.00,
  "MANDIOCA COM LINGUIÇA E BATATA": 71.00,
  "FILÉ COM MANDIOCA E BATATA": 120.70,
  "QUEIJO COM ORÉGANO (muçarela)": 24.00,
  "FILÉ DE TILÁPIA": 45.50,
  "SALAMINHO": 26.00,
  "BOLINHO DE BACALHAU": 31.00,
  "ADD DE QUEIJO, ALHO OU CEBOLA (unidade)": 3.00,
  "FEIJÃO AMIGO": 15.00,
  "VACA ATOLADA": 15.00,
  "CANJIQUINHA COM COSTELINHA": 15.00,
  "CAIPIRINHA": 19.00,
  "CAIPIRÍSSIMA (VODKA)": 21.00,
  "CAIPIVODKA": 26.00,
  "CAMPARI": 23.00,
  "CONHAQUE DOMEC": 20.00,
  "CONHAQUE DREHER": 13.00,
  "CONHAQUE PRESIDENTE": 12.00,
  "CUBA": 25.00,
  "GIM": 15.50,
  "MARTINI": 15.50,
  "RUM BACARDI": 19.50,
  "ST.REMY": 15.80,
  "VODKA ORLOFF": 15.80,
  "SODA ITALIANA": 15.00,
  "REFRIGERANTE LATA": 9.00,
  "KS": 7.00,
  "H2OH": 12.00,
  "SCHWEPPES": 9.50,
  "ÁGUA COM GÁS": 7.00,
  "ÁGUA TÔNICA": 9.50,
  "ÁGUA SEM GÁS": 6.00,
  "TEACHER'S": 32.80,
  "CAVALO BRANCO": 32.90,
  "RED LABEL": 34.90,
  "TAÇA": 15.50,
  "SUCOS NATURAIS": 14.70,
  "SUCOS LATA": 9.50,
  "CHÁ MATTE LEÃO": 9.50,
  "BRAHMA": 13.50,
  "STELLA ARTOIS": 17.00,
  "SPATEN": 15.50,
  "ORIGINAL": 15.50,
  "HALLS": 3.00,
  "CACHAÇA": 9.50
};

// Inicialização
document.addEventListener("DOMContentLoaded", () => {
  renderizarMesas();
  mostrarMesas();
});
