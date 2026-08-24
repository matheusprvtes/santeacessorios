/* ============================================================
   SANTÉ ACESSÓRIOS — LP Lista VIP | main.js
   Agência Rei
   ------------------------------------------------------------
   Rolagem, contagem regressiva, FAQ, validação inline do
   formulário, blindagem anti-spam e envio ao CRM.
   ============================================================ */

(() => {
  'use strict';

  /* ============================================================
     CONFIGURAÇÃO — ajuste aqui, não no meio do código
     ============================================================ */

  /* Endpoint dedicado da Sante no n8n. Antes este formulário caía no
     webhook compartilhado da agência, separado apenas pelo campo `funil`;
     `funil` e `cliente` seguem no payload como metadado. */
  const WEBHOOK_URL = 'https://n-8-n-n8n.rdbtlj.easypanel.host/webhook/santeacessorios-formulario-lista-vip';
  const FUNIL = 'sante';

  /* Cloudflare Turnstile (diretriz 15). Vazio = segue com honeypot
     + análise comportamental, sem quebrar nada. */
  const TURNSTILE_SITEKEY = '';

  /* Vazio = a confirmação aparece dentro do próprio formulário, sem sair
     da página. Preencha com 'obrigado.html' para voltar a redirecionar. */
  const REDIRECT_OK = '';

  /* Grupo de WhatsApp da Lista VIP. A confirmação aparece primeiro, dentro
     do formulário, e só depois a pessoa é levada ao grupo — sem esse
     intervalo ela sairia da página sem ler que o cadastro deu certo.
     Vazio desliga o redirecionamento e mantém só o botão. */
  const GRUPO_WHATSAPP = 'https://chat.whatsapp.com/DoMydwxilhL8NdmHv4kgHD';
  const ESPERA_GRUPO_MS = 2200;

  const REDUZIDO = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ============================================================
     MOTOR DE ROLAGEM — tudo num único requestAnimationFrame
     ============================================================ */
  const header = document.querySelector('[data-header]');
  const tarefas = [];
  let agendado = false;

  function frame() {
    agendado = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    for (let i = 0; i < tarefas.length; i++) tarefas[i](y, vh);
  }
  function agendar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(frame);
  }
  window.addEventListener('scroll', agendar, { passive: true });

  if (header) {
    tarefas.push((y) => header.classList.toggle('scrolled', y > 20));
    document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
  }

  /* Barra de progresso de leitura */
  const barra = document.getElementById('scrollProgress');
  if (barra) {
    tarefas.push((y) => {
      const total = document.documentElement.scrollHeight - window.innerHeight;
      barra.style.setProperty('--scroll-p', total > 0 ? clamp(y / total, 0, 1).toFixed(4) : '0');
    });
  }

  /* CTA fixo no mobile — some quando o formulário está à vista */
  const ctaFixo = document.getElementById('ctaFixo');
  const formCard = document.getElementById('formulario');
  if (ctaFixo) {
    tarefas.push((y, vh) => {
      /* Quando o formulário virou modal ele não está na página: aí o CTA
         fixo é o único caminho até ele e deve aparecer sempre. */
      const noModal = formCard && formCard.closest('#modalForm') !== null;
      let formVisivel = false;
      if (formCard && !noModal) {
        const r = formCard.getBoundingClientRect();
        formVisivel = r.top < vh && r.bottom > 0;
      }
      ctaFixo.classList.toggle('visible', y > vh * 0.7 && !formVisivel);
    });
  }

  window.addEventListener('resize', () => {
    if (header) document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
    agendar();
  });
  agendar();

  /* ============================================================
     REVELAÇÕES AO ROLAR (diretriz 12)
     ============================================================ */
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length) {
    const io = new IntersectionObserver((ents, obs) => {
      ents.forEach(e => {
        if (!e.isIntersecting) return;
        const d = Number(e.target.dataset.delay || 0);
        setTimeout(() => e.target.classList.add('in-view'), REDUZIDO ? 0 : d);
        obs.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
  }

  /* ============================================================
     CONTAGEM REGRESSIVA
     Só aparece se o JS rodar. Sem ele, as datas no texto já
     comunicam o prazo — nada de essencial se perde.
     ============================================================ */
  const contagem = document.getElementById('contagem');
  const rotulo = document.getElementById('contagemRotulo');
  if (contagem) {
    const inicio = new Date(contagem.dataset.inicio).getTime();
    const fim = new Date(contagem.dataset.fim).getTime();
    const el = {
      dias:  contagem.querySelector('[data-dias]'),
      horas: contagem.querySelector('[data-horas]'),
      min:   contagem.querySelector('[data-min]'),
      seg:   contagem.querySelector('[data-seg]')
    };
    const pad = n => String(Math.max(0, n)).padStart(2, '0');

    function tick() {
      const agora = Date.now();
      let alvo, texto;

      if (agora < inicio)      { alvo = inicio; texto = 'até a abertura da ação'; }
      else if (agora < fim)    { alvo = fim;    texto = 'a ação está no ar — encerra em'; }
      else {
        contagem.hidden = true;
        if (rotulo) { rotulo.textContent = 'A ação foi encerrada.'; rotulo.hidden = false; }
        clearInterval(timer);
        return;
      }

      const d = Math.max(0, alvo - agora);
      const seg = Math.floor(d / 1000);
      el.dias.textContent  = pad(Math.floor(seg / 86400));
      el.horas.textContent = pad(Math.floor((seg % 86400) / 3600));
      el.min.textContent   = pad(Math.floor((seg % 3600) / 60));
      el.seg.textContent   = pad(seg % 60);

      contagem.hidden = false;
      if (rotulo) { rotulo.textContent = texto; rotulo.hidden = false; }
    }

    tick();
    const timer = setInterval(tick, 1000);
  }

  /* ============================================================
     FAQ (acordeão)
     ============================================================ */
  document.querySelectorAll('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const aberto = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(aberto));
    });
  });

  /* ============================================================
     GALERIA COM ENCAIXE — pontos de posição
     ============================================================ */
  const galeria = document.getElementById('galeria');
  const pontos = document.querySelector('[data-galeria-dots]');
  if (galeria && pontos) {
    const fotos = Array.from(galeria.children);
    fotos.forEach(() => {
      const d = document.createElement('span');
      d.className = 'galeria-dot';
      pontos.appendChild(d);
    });
    const marcar = () => {
      const larg = galeria.scrollWidth / fotos.length;
      const i = clamp(Math.round(galeria.scrollLeft / larg), 0, fotos.length - 1);
      Array.from(pontos.children).forEach((d, j) => d.classList.toggle('is-live', j === i));
    };
    marcar();
    let pendente = false;
    galeria.addEventListener('scroll', () => {
      if (pendente) return;
      pendente = true;
      requestAnimationFrame(() => { marcar(); pendente = false; });
    }, { passive: true });
  }

  /* ============================================================
     CARROSSEL INFINITO — seção "A ação"
     A trilha tem dois conjuntos iguais e desliza metade da própria
     largura. As medidas vêm daqui porque a largura da coluna muda
     com a viewport, e o laço só fecha se a foto e o vão forem
     valores definidos em pixel.
     ============================================================ */
  const carrossel = document.querySelector('[data-carrossel]');
  if (carrossel) {
    const trilha = carrossel.querySelector('[data-carrossel-track]');
    const botao = carrossel.querySelector('[data-carrossel-pausa]');
    const rotulo = carrossel.querySelector('[data-carrossel-rotulo]');
    const VAO = 10;           // px entre as fotos
    const VELOCIDADE = 34;    // px/s — deriva lenta, para não competir com o texto

    function medirCarrossel() {
      const w = carrossel.clientWidth;
      if (!w) return;
      /* Cada foto ocupa ~78% da moldura: a espiada da seguinte é o que
         comunica que a faixa continua. Em telas estreitas, um pouco mais. */
      const slide = Math.round(w * (w < 520 ? 0.82 : 0.78));
      trilha.style.setProperty('--slide', slide + 'px');
      trilha.style.setProperty('--vao', VAO + 'px');
      const conjunto = 3 * (slide + VAO);     // exatamente metade da trilha
      trilha.style.setProperty('--dur', (conjunto / VELOCIDADE).toFixed(1) + 's');
    }
    medirCarrossel();

    if (botao) {
      let pausado = false;
      botao.addEventListener('click', () => {
        pausado = !pausado;
        carrossel.classList.toggle('esta-pausado', pausado);
        botao.setAttribute('aria-pressed', String(pausado));
        if (rotulo) rotulo.textContent = pausado ? 'Retomar rotação das fotos' : 'Pausar rotação das fotos';
      });
    }

    if ('ResizeObserver' in window) {
      new ResizeObserver(medirCarrossel).observe(carrossel);
    } else {
      window.addEventListener('resize', medirCarrossel);
    }
  }

  /* ============================================================
     COOKIES (diretriz 14) — nunca por cima do CTA do hero
     ============================================================ */
  const cookieBar = document.getElementById('cookieBar');
  if (cookieBar) {
    const KEY = 'sante_cookie_consent';
    let salvo = null;
    try { salvo = localStorage.getItem(KEY); } catch (e) { /* indisponível */ }

    const medir = () => document.documentElement.style.setProperty('--cookie-h', cookieBar.offsetHeight + 'px');
    const fechar = (v) => {
      try { localStorage.setItem(KEY, v); } catch (e) { /* no-op */ }
      cookieBar.classList.remove('show');
      document.body.classList.remove('cookie-visible');
      document.documentElement.style.setProperty('--cookie-h', '0px');
    };

    if (!salvo) {
      let exibido = false;
      const ctaHero = document.getElementById('cta-hero');
      const ctaNaTela = () => {
        if (!ctaHero) return false;
        const r = ctaHero.getBoundingClientRect();
        return r.top < window.innerHeight && r.bottom > 0;
      };
      const exibir = () => {
        if (exibido) return;
        exibido = true;
        medir();
        cookieBar.classList.add('show');
        document.body.classList.add('cookie-visible');
        window.removeEventListener('scroll', aoRolar);
        window.addEventListener('resize', medir);
      };
      const aoRolar = () => { if (window.scrollY > window.innerHeight * 0.5) exibir(); };
      window.addEventListener('scroll', aoRolar, { passive: true });

      const fallback = () => {
        if (exibido) return;
        if (!ctaNaTela()) exibir();
        else setTimeout(fallback, 4000);
      };
      setTimeout(fallback, 8000);
    }

    cookieBar.querySelector('[data-cookie-accept]')?.addEventListener('click', () => fechar('accepted'));
    cookieBar.querySelector('[data-cookie-reject]')?.addEventListener('click', () => fechar('rejected'));
  }

  /* ============================================================
     MODAL DO FORMULÁRIO (só abaixo de 900px)
     O mesmo nó do formulário é movido para dentro do modal e
     devolvido ao hero conforme a largura. Nada é duplicado: dois
     formulários no DOM significariam ids repetidos e dois envios.
     Mover o nó preserva os listeners, que ficam no elemento.
     ============================================================ */
  const modal = document.getElementById('modalForm');
  const modalCorpo = document.getElementById('modalCorpo');
  const cartaoForm = document.getElementById('formulario');
  const mqMobile = window.matchMedia('(max-width: 899px)');

  if (modal && modalCorpo && cartaoForm) {
    const hostHero = cartaoForm.parentElement;
    const ancoraHero = cartaoForm.nextElementSibling;   // .hero-art
    let ultimoGatilho = null;

    const paraModal = () => {
      if (cartaoForm.parentElement !== modalCorpo) modalCorpo.appendChild(cartaoForm);
    };
    const paraHero = () => {
      if (cartaoForm.parentElement !== hostHero) hostHero.insertBefore(cartaoForm, ancoraHero);
    };

    function focaveis() {
      return Array.from(modal.querySelectorAll(
        'a[href], button:not([disabled]), input:not([type=hidden]):not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
      )).filter(el => el.getClientRects().length > 0);
    }

    /* O fechamento só esconde o modal depois da animação. Se alguém tocar
       num CTA nesse meio-tempo, o timeout antigo apagaria o modal recém-aberto
       — por isso ele é sempre cancelado ao abrir. */
    let timerFechar = null;

    function abrir(gatilho) {
      if (!mqMobile.matches) return;
      clearTimeout(timerFechar);
      timerFechar = null;
      if (!modal.hidden && modal.classList.contains('is-open')) return;
      ultimoGatilho = gatilho || null;
      modal.hidden = false;
      void modal.offsetWidth;                 // reflow: a transição precisa sair do estado inicial
      modal.classList.add('is-open');
      document.body.classList.add('modal-aberto');
      const primeiro = cartaoForm.querySelector('input:not([type=hidden])');
      setTimeout(() => primeiro && primeiro.focus({ preventScroll: true }), REDUZIDO ? 0 : 340);
    }

    function fechar(imediato) {
      if (modal.hidden) return;
      modal.classList.remove('is-open');
      document.body.classList.remove('modal-aberto');
      clearTimeout(timerFechar);
      if (imediato || REDUZIDO) { modal.hidden = true; timerFechar = null; }
      else timerFechar = setTimeout(() => { modal.hidden = true; timerFechar = null; }, 340);
      if (ultimoGatilho) { ultimoGatilho.focus({ preventScroll: true }); ultimoGatilho = null; }
    }

    function sincronizar() {
      if (mqMobile.matches) paraModal();
      else { fechar(true); paraHero(); }
    }

    /* Qualquer CTA que aponte para o formulário abre o modal no mobile */
    document.addEventListener('click', (e) => {
      const alvo = e.target.closest('a[href="#formulario"]');
      if (!alvo || !mqMobile.matches) return;
      e.preventDefault();
      abrir(alvo);
    });

    modal.querySelectorAll('[data-modal-fechar]').forEach(el =>
      el.addEventListener('click', () => fechar()));

    document.addEventListener('keydown', (e) => {
      if (modal.hidden) return;
      if (e.key === 'Escape') { fechar(); return; }
      if (e.key !== 'Tab') return;
      /* Prende o foco no painel enquanto ele está aberto */
      const f = focaveis();
      if (!f.length) return;
      const pri = f[0], ult = f[f.length - 1];
      if (e.shiftKey && document.activeElement === pri) { e.preventDefault(); ult.focus(); }
      else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); pri.focus(); }
    });

    mqMobile.addEventListener('change', sincronizar);
    sincronizar();
  }

  /* ============================================================
     A FORMIGA DO CONTORNO
     Cada botão ganha um traçado próprio, medido a partir do seu
     tamanho real — a pílula muda de largura conforme o rótulo, então
     um caminho fixo não serviria para todos.
     ============================================================ */
  (function formigas() {
    if (REDUZIDO) return;

    const botoes = Array.from(document.querySelectorAll('.btn'));
    if (!botoes.length) return;

    const temCaminho = window.CSS && CSS.supports &&
      CSS.supports('offset-path', 'path("M0 0 L1 1")');
    const pontFino = window.matchMedia('(hover: hover) and (pointer: fine)');
    const VELOCIDADE = 300;   // px/s — passo calmo, para dar tempo de ver

    /* O corpo da formiga é o ícone enviado pela Sante, aplicado como
       máscara em `.btn-formiga i` (ver styles.css). O arquivo já sai do
       preparo recortado, em branco e girado para apontar em +X — que é a
       direção em que `offset-rotate: auto` alinha o elemento. */
    const GLIFO = '<i></i>';

    /* Contorno de pílula: cantos com raio de meia altura */
    function caminhoPilula(w, h, recuo) {
      const W = w - recuo * 2, H = h - recuo * 2;
      const r = Math.min(H / 2, W / 2);
      const x = recuo, y = recuo;
      return `M ${(x + r).toFixed(2)} ${y.toFixed(2)}` +
        ` H ${(x + W - r).toFixed(2)}` +
        ` A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(x + W).toFixed(2)} ${(y + r).toFixed(2)}` +
        ` V ${(y + H - r).toFixed(2)}` +
        ` A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(x + W - r).toFixed(2)} ${(y + H).toFixed(2)}` +
        ` H ${(x + r).toFixed(2)}` +
        ` A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${x.toFixed(2)} ${(y + H - r).toFixed(2)}` +
        ` V ${(y + r).toFixed(2)}` +
        ` A ${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${(x + r).toFixed(2)} ${y.toFixed(2)} Z`;
    }

    function medir(btn) {
      const trilha = btn.querySelector(':scope > .btn-trilha');
      if (!trilha) return;
      const r = btn.getBoundingClientRect();
      /* Botões dentro do modal fechado medem zero: o ResizeObserver
         chama de novo assim que eles ganham tamanho. */
      if (r.width < 4 || r.height < 4) return;
      const svg = trilha.querySelector('svg');
      const path = trilha.querySelector('path');
      const d = caminhoPilula(r.width, r.height, 1);
      svg.setAttribute('viewBox', `0 0 ${r.width.toFixed(2)} ${r.height.toFixed(2)}`);
      path.setAttribute('d', d);
      const perimetro = path.getTotalLength();
      btn.style.setProperty('--perimetro', perimetro.toFixed(1));
      btn.style.setProperty('--caminho', `path("${d}")`);
      btn.style.setProperty('--passeio',
        Math.min(3, Math.max(1.4, perimetro / VELOCIDADE)).toFixed(2) + 's');
    }

    botoes.forEach(btn => {
      const trilha = document.createElement('span');
      trilha.className = 'btn-trilha';
      trilha.setAttribute('aria-hidden', 'true');
      trilha.innerHTML = '<svg preserveAspectRatio="none"><path/></svg>' +
        (temCaminho ? '<span class="btn-formiga">' + GLIFO + '</span>' : '');
      btn.appendChild(trilha);
      medir(btn);

      const ligar = () => {
        btn.classList.remove('is-formigando');
        void btn.offsetWidth;              // reinicia a animação a cada acionamento
        btn.classList.add('is-formigando');
      };
      const desligar = () => btn.classList.remove('is-formigando');

      if (pontFino.matches) {
        btn.addEventListener('pointerenter', ligar);
        btn.addEventListener('pointerleave', desligar);
        btn.addEventListener('focus', ligar);
        btn.addEventListener('blur', desligar);
      } else {
        /* No toque a formiga parte no instante em que o dedo encosta.
           Nada é adiado: o clique segue seu caminho normalmente. */
        let timer = null;
        btn.addEventListener('pointerdown', () => {
          ligar();
          clearTimeout(timer);
          const dur = parseFloat(getComputedStyle(btn).getPropertyValue('--passeio')) || 1.5;
          timer = setTimeout(desligar, dur * 1000 + 80);
        }, { passive: true });
      }
    });

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(ents => ents.forEach(e => medir(e.target)));
      botoes.forEach(b => ro.observe(b));
    } else {
      window.addEventListener('resize', () => botoes.forEach(medir));
    }
  })();

  /* ============================================================
     FORMULÁRIO
     ============================================================ */
  const form = document.getElementById('listaForm');
  if (!form) return;

  const sucesso = document.getElementById('formSuccess');
  const alerta = document.getElementById('formAlert');
  const alertaTexto = document.getElementById('formAlertText');
  const btn = document.getElementById('cta-form');
  const consent = form.querySelector('[name="consentimento"]');
  const consentLabel = form.querySelector('[data-consent-label]');
  const hp1 = document.getElementById('f-sobrenome-extra');
  const hp2 = document.getElementById('f-confirme-email');

  /* ---- Sanitização (diretriz 15) ---- */
  function limpar(v, max) {
    return String(v == null ? '' : v)
      .replace(/<[^>]*>/g, '')
      .replace(/[\x00-\x1F\x7F]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max || 200);
  }

  const DDD_VALIDOS = new Set([
    11,12,13,14,15,16,17,18,19,21,22,24,27,28,31,32,33,34,35,37,38,
    41,42,43,44,45,46,47,48,49,51,53,54,55,61,62,63,64,65,66,67,68,69,
    71,73,74,75,77,79,81,82,83,84,85,86,87,88,89,91,92,93,94,95,96,97,98,99
  ]);

  const EMAIL_DESCARTAVEL = new Set([
    'mailinator.com','yopmail.com','tempmail.com','temp-mail.org','10minutemail.com',
    'guerrillamail.com','sharklasers.com','trashmail.com','throwawaymail.com','getnada.com',
    'maildrop.cc','dispostable.com','fakeinbox.com','mytemp.email','emailtemporario.com.br',
    'tempmailo.com','moakt.com','mailnesia.com','spam4.me','grr.la','mohmal.com',
    'minuteinbox.com','tempr.email','burnermail.io','inboxbear.com'
  ]);

  const DOMINIO_TIPICO = {
    'gmail.con':'gmail.com','gmail.co':'gmail.com','gmial.com':'gmail.com','gmai.com':'gmail.com',
    'gmail.cm':'gmail.com','hotmail.con':'hotmail.com','hotmial.com':'hotmail.com',
    'hotmai.com':'hotmail.com','outlook.con':'outlook.com','yahoo.con':'yahoo.com',
    'uol.com':'uol.com.br','bol.com':'bol.com.br'
  };

  const SPAM = /(https?:\/\/|www\.|\[url|\{\{)/i;

  function mascararTel(v) {
    const d = String(v || '').replace(/\D/g, '').slice(0, 11);
    if (d.length > 6) return `(${d.slice(0,2)}) ${d.slice(2, d.length === 11 ? 7 : 6)}-${d.slice(d.length === 11 ? 7 : 6)}`;
    if (d.length > 2) return `(${d.slice(0,2)}) ${d.slice(2)}`;
    if (d.length > 0) return `(${d}`;
    return '';
  }

  const capitalizar = s => s.split(/([ \-'’])/).map(t => {
    if (!/\p{L}/u.test(t)) return t;
    if (t === t.toLowerCase() || t === t.toUpperCase()) return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
    return t;
  }).join('');

  /* Só o PRIMEIRO nome é pedido: não exigir sobrenome aqui seria
     inventar uma regra que o formulário não pede. */
  function validarNome(v) {
    const s = limpar(v, 40);
    if (!s)                    return { ok:false, msg:'Informe o seu primeiro nome.' };
    if (SPAM.test(s))          return { ok:false, msg:'O nome não pode conter links.' };
    if (/\d/.test(s))          return { ok:false, msg:'O nome não pode conter números.' };
    if (!/^[A-Za-zÀ-ÖØ-öø-ÿ'’\- ]+$/.test(s)) return { ok:false, msg:'Use apenas letras no seu nome.' };
    if (s.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g,'').length < 2) return { ok:false, msg:'Informe um nome válido.' };
    if (/(.)\1{3,}/.test(s))   return { ok:false, msg:'Informe um nome válido.' };
    return { ok:true, value: capitalizar(s) };
  }

  function validarEmail(v) {
    const s = limpar(v, 120).toLowerCase();
    if (!s) return { ok:false, msg:'Informe o seu e-mail.' };
    if (!/^[^\s@,;]+@[^\s@,;]+\.[a-z]{2,}$/i.test(s)) return { ok:false, msg:'E-mail inválido. Exemplo: nome@email.com' };
    if (/\.\./.test(s) || /^[.@]|[.@]$/.test(s))      return { ok:false, msg:'E-mail inválido. Confira a digitação.' };
    const dom = s.split('@')[1];
    if (DOMINIO_TIPICO[dom])        return { ok:false, msg:`Você quis dizer @${DOMINIO_TIPICO[dom]}?` };
    if (EMAIL_DESCARTAVEL.has(dom)) return { ok:false, msg:'Use um e-mail permanente para receber o aviso.' };
    return { ok:true, value: s };
  }

  function validarWhats(v) {
    const d = String(v || '').replace(/\D/g, '');
    if (!d)                             return { ok:false, msg:'Informe o seu WhatsApp com DDD.' };
    if (d.length < 10 || d.length > 11) return { ok:false, msg:'Informe DDD + número (10 ou 11 dígitos).' };
    if (/^(\d)\1+$/.test(d))            return { ok:false, msg:'Informe um número válido.' };
    if (!DDD_VALIDOS.has(Number(d.slice(0,2))))  return { ok:false, msg:'DDD inexistente. Confira os 2 primeiros dígitos.' };
    if (d.length === 11 && d[2] !== '9')         return { ok:false, msg:'Celular com 11 dígitos deve começar com 9 após o DDD.' };
    if (d.length === 10 && !/[2-5]/.test(d[2]))  return { ok:false, msg:'Número inválido. Se for celular, inclua o 9.' };
    return { ok:true, value: d };
  }

  const VALIDADORES = { nome: validarNome, whatsapp: validarWhats, email: validarEmail };

  const caixaErro = n => form.querySelector(`[data-error-for="${n}"]`);

  function marcarErro(input, msg) {
    input.classList.add('is-invalid');
    input.classList.remove('is-valid');
    input.setAttribute('aria-invalid', 'true');
    const b = caixaErro(input.name);
    if (b) { b.textContent = msg; b.hidden = false; }
  }
  function marcarOk(input) {
    input.classList.remove('is-invalid');
    input.classList.add('is-valid');
    input.removeAttribute('aria-invalid');
    const b = caixaErro(input.name);
    if (b) { b.hidden = true; b.textContent = ''; }
  }
  function limparEstado(input) {
    input.classList.remove('is-invalid', 'is-valid');
    input.removeAttribute('aria-invalid');
    const b = caixaErro(input.name);
    if (b) { b.hidden = true; b.textContent = ''; }
  }

  function validarCampo(input, aplicar) {
    const fn = VALIDADORES[input.name];
    if (!fn) return true;
    const r = fn(input.value);
    if (!r.ok) { marcarErro(input, r.msg); return false; }
    marcarOk(input);
    if (aplicar && r.value !== undefined) {
      input.value = input.type === 'tel' ? mascararTel(r.value) : r.value;
    }
    return true;
  }

  /* Validação viva: o acerto aparece na hora; o erro só depois do
     primeiro blur, para não acusar enquanto a pessoa ainda digita. */
  Object.keys(VALIDADORES).forEach(nome => {
    const input = form.querySelector(`[name="${nome}"]`);
    if (!input) return;
    let tocado = false;

    if (input.type === 'tel') {
      input.addEventListener('input', () => { input.value = mascararTel(input.value); });
    }
    input.addEventListener('input', () => {
      if (VALIDADORES[nome](input.value).ok) marcarOk(input);
      else if (tocado) validarCampo(input, false);
      else limparEstado(input);
    });
    input.addEventListener('blur', () => {
      tocado = true;
      if (input.value.trim() !== '') validarCampo(input, false);
      else limparEstado(input);
    });
  });

  if (consent) {
    consent.addEventListener('change', () => {
      if (!consent.checked) return;
      consentLabel && consentLabel.classList.remove('is-error');
      const b = caixaErro('consentimento');
      if (b) b.hidden = true;
    });
  }

  /* ============================================================
     BLINDAGEM ANTI-SPAM (diretriz 15)
     ============================================================ */
  const ABERTO_EM = Date.now();
  const MIN_MS = 5000;
  const MIN_INTERACOES = 4;
  const REENVIO_MS = 10 * 60 * 1000;
  const CHAVE = 'sante_lista_envio';

  let interacoes = 0;
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => {
    document.addEventListener(ev, e => { if (e.isTrusted) interacoes++; },
      { passive: true, capture: true });
  });

  const tokenHumano = 'sante_' + ABERTO_EM.toString(36) + '_' + Math.random().toString(36).slice(2, 10);

  let turnstileId = null;
  const slot = document.getElementById('turnstileSlot');
  if (TURNSTILE_SITEKEY && slot) {
    window.onTurnstileLoad = () => {
      if (!window.turnstile) return;
      turnstileId = window.turnstile.render(slot, { sitekey: TURNSTILE_SITEKEY, theme: 'light', size: 'flexible' });
    };
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onTurnstileLoad&render=explicit';
    s.async = true; s.defer = true;
    document.head.appendChild(s);
  }
  function tokenTurnstile() {
    if (!TURNSTILE_SITEKEY || !window.turnstile) return '';
    try { return window.turnstile.getResponse(turnstileId) || ''; } catch (e) { return ''; }
  }

  function duplicado(email) {
    try {
      const b = localStorage.getItem(CHAVE);
      if (!b) return false;
      const u = JSON.parse(b);
      return Date.now() - u.ts <= REENVIO_MS && u.email === email;
    } catch (e) { return false; }
  }
  function registrar(email) {
    try { localStorage.setItem(CHAVE, JSON.stringify({ email, ts: Date.now() })); } catch (e) {}
  }

  function avisar(msg, tipo) {
    if (!alerta || !alertaTexto) return;
    alerta.classList.toggle('form-alert--success', tipo === 'ok');
    alerta.classList.toggle('form-alert--error', tipo !== 'ok');
    alertaTexto.textContent = msg;
    alerta.hidden = false;
  }

  /* ============================================================
     ENVIO
     ============================================================ */
  let enviando = false;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (enviando) return;
    if (alerta) alerta.hidden = true;

    /* 1 — honeypot: bot preencheu campo invisível, descarta em silêncio */
    if ((hp1 && hp1.value.trim() !== '') || (hp2 && hp2.value.trim() !== '')) return;

    /* 2 — campos obrigatórios */
    let primeiro = null;
    Object.keys(VALIDADORES).forEach(nome => {
      const input = form.querySelector(`[name="${nome}"]`);
      if (input && !validarCampo(input, true) && !primeiro) primeiro = input;
    });
    if (primeiro) {
      /* Além da marcação campo a campo, uma mensagem geral: sem ela o
         clique no botão pode parecer que simplesmente não fez nada. */
      avisar('Confira os campos destacados e tente novamente.');
      primeiro.focus();
      primeiro.scrollIntoView({ behavior: REDUZIDO ? 'auto' : 'smooth', block: 'center' });
      return;
    }

    /* 3 — consentimento LGPD */
    if (consent && !consent.checked) {
      consentLabel && consentLabel.classList.add('is-error');
      const b = caixaErro('consentimento');
      if (b) { b.textContent = 'Marque a autorização para continuar.'; b.hidden = false; }
      avisar('Precisamos da sua autorização para enviar as informações.');
      consent.focus();
      return;
    }

    /* 4 — tempo mínimo */
    const decorrido = Date.now() - ABERTO_EM;
    if (decorrido < MIN_MS) { avisar('Aguarde alguns segundos e envie novamente.'); return; }

    /* 5 — prova de interação humana */
    if (interacoes < MIN_INTERACOES) {
      avisar('Não foi possível validar o envio. Recarregue a página e tente de novo.');
      return;
    }

    /* 6 — Turnstile, quando configurado */
    const tsToken = tokenTurnstile();
    if (TURNSTILE_SITEKEY && !tsToken) { avisar('Confirme a verificação de segurança para continuar.'); return; }

    /* 7 — reenvio duplicado */
    const emailVal = form.querySelector('[name="email"]').value.trim().toLowerCase();
    if (duplicado(emailVal)) {
      avisar('Você já está na Lista VIP Sante. Fique de olho no seu WhatsApp e e-mail.', 'ok');
      return;
    }

    enviando = true;
    const rotuloBtn = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Enviando...';

    const payload = {};
    new FormData(form).forEach((v, k) => { payload[k] = limpar(v, 200); });
    delete payload.sobrenome_extra;      // honeypots nunca chegam ao CRM
    delete payload.confirme_email;
    delete payload['cf-turnstile-response'];

    const url = new URLSearchParams(window.location.search);
    payload.utm_source   = limpar(url.get('utm_source') || 'organico', 100);
    payload.utm_medium   = limpar(url.get('utm_medium') || '', 100);
    payload.utm_campaign = limpar(url.get('utm_campaign') || '', 100);
    payload.utm_content  = limpar(url.get('utm_content') || '', 100);
    payload.utm_term     = limpar(url.get('utm_term') || '', 100);
    payload.gclid        = limpar(url.get('gclid') || '', 200);
    payload.fbclid       = limpar(url.get('fbclid') || '', 200);

    payload.funil = FUNIL;
    payload.cliente = 'sante-acessorios';
    payload.origem_lead = 'lp_lista_vip_sante';
    payload.pagina = window.location.pathname;
    payload.submittedAt = new Date().toISOString();

    payload.tempo_preenchimento = Math.round(decorrido / 1000);
    payload.interacoes = interacoes;
    payload.token_humano = tokenHumano;
    if (tsToken) payload.turnstile_token = tsToken;

    /* Pixels da Sante — disparam só se as tags estiverem instaladas */
    if (typeof fbq === 'function') fbq('track', 'Lead');
    if (typeof gtag === 'function') gtag('event', 'generate_lead', { event_category: 'lista_vip', event_label: FUNIL });
    if (typeof dataLayer !== 'undefined' && dataLayer.push) {
      dataLayer.push({ event: 'lista_vip_cadastro', funil: FUNIL });
    }

    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 12000);
      const resp = await fetch(WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl.signal
      });
      clearTimeout(t);
      if (!resp.ok) throw new Error('HTTP ' + resp.status);

      registrar(emailVal);
      if (REDIRECT_OK) { window.location.href = REDIRECT_OK; return; }
      form.hidden = true;
      if (sucesso) sucesso.hidden = false;

      /* Leva ao grupo depois que a confirmação já está na tela. Se o
         navegador bloquear a troca de página, o botão continua ali. */
      if (GRUPO_WHATSAPP) {
        window.setTimeout(function () {
          window.location.href = GRUPO_WHATSAPP;
        }, ESPERA_GRUPO_MS);
      }

    } catch (err) {
      /* Diretriz 16 — mensagem amigável, nunca o erro cru */
      enviando = false;
      btn.disabled = false;
      btn.textContent = rotuloBtn;
      if (TURNSTILE_SITEKEY && window.turnstile) {
        try { window.turnstile.reset(turnstileId); } catch (e) {}
      }
      avisar('Tivemos um problema temporário ao enviar. Tente novamente em instantes — ou fale com a gente no WhatsApp.');
    }
  });

})();
