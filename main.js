/* ============================================================
   SANTÉ ACESSÓRIOS — LP Lista VIP | main.js
   Agência Rei
   ------------------------------------------------------------
   Rolagem, contagem regressiva, FAQ, galeria, carrossel, a
   formiga dos botões e o evento de conversão do clique no grupo.
   A página não tem formulário: os CTAs vão direto ao WhatsApp.
   ============================================================ */

(() => {
  'use strict';

  /* ============================================================
     CONFIGURAÇÃO — ajuste aqui, não no meio do código
     ============================================================ */

  /* Rótulo do funil, usado nos eventos de conversão. */
  const FUNIL = 'sante';

  /* A página não tem mais formulário: os CTAs levam direto ao grupo de
     WhatsApp, e o link fica no href de cada botão no HTML. Não há
     webhook, validação nem envio a partir daqui. */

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

  /* CTA fixo no mobile — entra depois da primeira dobra */
  const ctaFixo = document.getElementById('ctaFixo');
  if (ctaFixo) {
    tarefas.push((y, vh) => {
      ctaFixo.classList.toggle('visible', y > vh * 0.7);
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
     CONVERSÃO — o clique que leva ao grupo
     Sem formulário, a ação de conversão passou a ser o clique no
     CTA. Dispara uma vez por carregamento: um mesmo visitante
     clicando em dois botões é uma conversão, não duas.

     Atenção: isto mede a INTENÇÃO de entrar no grupo, não a
     entrada confirmada — o WhatsApp não devolve esse retorno.
     ============================================================ */
  (function () {
    let contou = false;

    document.addEventListener('click', (e) => {
      const link = e.target.closest && e.target.closest('a[href*="chat.whatsapp.com"]');
      if (!link || contou) return;
      contou = true;

      if (typeof fbq === 'function') fbq('track', 'Lead');
      if (typeof gtag === 'function') {
        gtag('event', 'generate_lead', { event_category: 'lista_vip', event_label: FUNIL });
      }
      if (typeof dataLayer !== 'undefined' && dataLayer.push) {
        dataLayer.push({
          event: 'lista_vip_grupo',
          funil: FUNIL,
          cta: link.getAttribute('data-cta') || ''
        });
      }
    }, true);
  })();

})();
