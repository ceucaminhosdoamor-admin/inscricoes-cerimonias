// Configuração do site do Céu. Edite só este arquivo.
window.CEU = {
  // URL do app da Web do Apps Script (termina em /exec). Vazio = modo prévia: nada é enviado.
  API: 'https://script.google.com/macros/s/AKfycbzvdCoqDxxbFC8U8nF51lQn1eMLgQImJKyB7_0AbwE07nxvIwjKL5dhFn_uwVQaOmfN/exec',

  // Link de convite da Comunidade Céu Caminhos do Amor no WhatsApp.
  COMUNIDADE: 'https://chat.whatsapp.com/DWF8UlRUFAPG60qy7mI3gd',

  // Valor de troca. Use o mesmo que está na aba Config da planilha.
  // Canal do YouTube do Céu (a seção "Conheça a nossa história" só aparece se isto estiver preenchido).
  YOUTUBE: 'https://www.youtube.com/@C%C3%A9uCaminhosdoAmor',

  VALOR: 'R$ 150,00',

  // Arte da cerimônia (pasta img/cerimonias, um arquivo por mês). true = no celular usa a versão em pé (AAAA-MM-celular.webp).
  ARTE_CELULAR: false,

  ENDERECO: 'Rua Amazonas, s/nº, Coronel Freitas, SC',
  MAPA: 'https://maps.google.com/?q=Céu+Caminhos+do+Amor+Coronel+Freitas',

  // Dúvidas no privado. Número com DDD, só dígitos.
  CONTATOS: [
    { nome: 'Madrinha Cleu', fone: '49991050696' },
    { nome: 'Padrinho Beto', fone: '49991167763' },
    { nome: 'Tatanka (Vítor)', fone: '49999263710' },
    { nome: 'Lua Branca (Eduarda)', fone: '48996762706' }
  ],

  // Usada no modo prévia ou se o servidor não responder. A fonte oficial é a aba Agenda da planilha.
  AGENDA: [
    ['2027-02-06', 'Abertura de Portais'], ['2027-03-06', 'Águas de Março'], ['2027-04-03', 'Força da Águia'],
    ['2027-05-01', 'Flores de Pachamama'], ['2027-06-05', 'Reencontro de Alma'], ['2027-07-03', 'Animais de Poder'],
    ['2027-08-07', 'O Som do Coração'], ['2027-09-04', 'Flores do Amor'], ['2027-10-02', 'Criança Interior'],
    ['2027-11-06', 'Ancestralidade'], ['2027-12-04', 'Celebração dos 15 anos do Céu']
  ]
};
