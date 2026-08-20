# LP Lista VIP — Sante Acessórios

Landing page estática de captação para a ação de 28 a 31/08/2026.
**Sem build, sem framework, sem dependência.**

## Deploy

Site estático: suba a pasta e pronto. Na Vercel, *Add New → Project* → Framework Preset
**Other**, Build Command e Output Directory vazios. Todos os caminhos são relativos.

| Arquivo | Função |
|---|---|
| `index.html` | A landing page (9 blocos da copy) |
| `styles.css` | Design system da Sante + estilos da LP |
| `main.js` | Rolagem, contagem regressiva, FAQ, formulário e envio |
| `obrigado.html` | Página de conversão (destino após o cadastro) |
| `img/` | 7 fotos editoriais + logotipo |
| `favicon.svg` · `robots.txt` · `sitemap.xml` · `site.webmanifest` | Suporte |

---

## ⚠️ Pendências antes de publicar

### 1. Domínio final
Está como `https://lojasante.com.br/lista-vip` (placeholder). Troque em:
- `index.html` → `canonical`, `og:url`, `og:image` e os `@id`/`url` do JSON-LD
- `sitemap.xml` → a `<loc>` · `robots.txt` → a linha `Sitemap:`

### 2. URL da Política de Privacidade da Sante  ← mais urgente
Os **4 links de privacidade** apontam hoje para a raiz `https://lojasante.com.br/`,
porque a URL da política não veio nos arquivos. A diretriz 14 exige link visível e
correto, e o texto de privacidade da própria copy manda consultá-la.
Troque nos 4 pontos: consentimento do formulário, texto de privacidade, rodapé e
barra de cookies. **Preferi a raiz a arriscar um caminho adivinhado que daria 404.**

### 3. Pixels da Sante
Os slots estão prontos e comentados no `index.html` (um no `<head>`, outro antes do
`</body>`). Cole ali o GTM, o Meta Pixel e o GA4 da Sante. O `main.js` já dispara,
**de forma condicional**, quando as tags existirem:

| Evento | Dispara |
|---|---|
| `fbq('track', 'Lead')` | se o Meta Pixel estiver carregado |
| `gtag('event', 'generate_lead')` | se o gtag estiver carregado |
| `dataLayer.push({event:'lista_vip_cadastro'})` | se houver GTM |

Sem as tags instaladas, nada quebra — as chamadas são verificadas antes.

### 4. Cloudflare Turnstile (diretriz 15)
Cole a site key em `main.js` → `TURNSTILE_SITEKEY`. Vazia, o formulário segue
protegido por honeypot duplo, tempo mínimo, prova de interação e anti-reenvio.
Com a chave, valide o `turnstile_token` no n8n contra a secret key — senão a
proteção é só visual.

### 5. CDN + WAF (diretriz 16)
Aponte o domínio via Cloudflare e ative WAF + Bot Fight Mode.

### 6. Fotos oficiais da Sante  ← bloqueado
As 9 fotos em `img/` são editoriais de joalheria em fundo neutro, **não são material
oficial da Sante**. Para trocá-las falta o arquivo: a loja
(`lojasante.com.br`, plataforma Tiendanube) publica **apenas foto de produto em fundo
branco**, sem nenhum editorial com modelo, e o CDN entrega no máximo **1024px**.
Nenhuma das duas coisas serve para os retratos verticais que a LP usa — colar recorte
de produto em fundo branco sobre o terracota quebraria o layout.

O que resolve: os arquivos originais da campanha/lookbook. Com eles na pasta, a troca
são poucos minutos, porque cada foto é referenciada por nome (`foto-sante-1` a `-9`).

---

## Decisões tomadas na produção

**Frete grátis: R$ 249 em todos os pontos.** A copy trazia `R$ 249` no hero mas
`[CONFIRMAR VALOR FINAL]` nos blocos 2 e 6. Uniformizei pelo valor que já estava
escrito. Os três pontos aparecem no hero, no bloco da ação e no bloco de faixas —
se o número mudar, são 3 lugares no `index.html` mais o `obrigado.html`.

**"Vem aí uma ação especial no formigueiro."** Mantive a chamada literal, como manda
a diretriz 1. Vale confirmar com a Sante se "formigueiro" é intencional — para uma
marca de acessórios a palavra destoa do resto da copy, mas não é papel do
desenvolvimento reescrever.

**Só o primeiro nome é validado como tal.** O campo pede "Primeiro nome", então a
validação aceita um nome único (`Ana` passa). Exigir sobrenome aqui seria inventar
uma regra que o formulário não pede.

---

## Paleta — esquema invertido

O terracota da marca é o **fundo** da página inteira; o amarelo claro é a **tinta**.

| Token | Valor | Uso |
|---|---|---|
| `--cream` | `#A84730` | fundo padrão (o terracota da marca) |
| `--bg-deep` | `#953F2B` | seções alternadas |
| `--bg-deepest` | `#7D3524` | urgência, rodapé, cookies, modal e campos do formulário |
| `--butter` | `#F2EECB` | texto, carimbos, ornamentos |
| `--paper` | `#FFFFFF` | contorno e texto dos CTAs |
| `--surface` | `rgba(92,26,14,.20)` | cartões sobre o terracota |

O ritmo entre seções vem de **camadas do mesmo terracota**, não de trocar a família de
cor. Os carimbos (selo do hero, tarja de período, numeração dos passos) invertem de
novo: papel amarelo com tinta terracota.

### CTAs: só contorno

Sem preenchimento, traço fino branco. Num fundo inteiramente terracota, o branco puro é
o valor mais claro da página — o botão se destaca por **luminosidade**, não por área de
cor, e cumpre a diretriz 8 sem bloco sólido. O hover aplica uma lavada de 12% apenas
como retorno ao toque.

### ⚠️ Os cartões escurecem, nunca clareiam

Esta é a regra menos óbvia do arquivo. O terracota `#A84730` é **mais claro** que o
vermelho usado antes, e a tinta é clara — então qualquer véu branco por cima do fundo
aproxima cartão e texto e derruba o contraste. Com 10% de branco, até o amarelo em
opacidade **cheia** cai para 4,07:1 e reprova.

Por isso `--surface`, `--sand` e `--sand-deep` são véus **escuros** (`rgba(92,26,14,…)`):
o cartão recua, o texto salta. Pelo mesmo motivo os campos do formulário usam
`--bg-deepest` em vez do fundo da página — sobre o fundo puro, o rótulo flutuante
ficava em 4,21:1.

### ⚠️ Não há espaço para "texto apagado"

A margem para um tom secundário é ainda menor do que era no vermelho: a 0,93 de
opacidade o texto cai para **4,50:1**, no limite. O piso seguro é **0,92** — por isso
`--text`, `--text-soft` e `--text-mute` ficam quase juntos (100% / 96% / 92%) e a
hierarquia é conduzida por **tamanho e peso**, não por tom. Não baixe essas opacidades.

Contraste medido no pixel — o texto é apagado, a página é fotografada e a cor real do
fundo é lida atrás de cada trecho, o que também cobre gradientes e sobreposições. Os
**131 textos passam no AA**, pior caso 4,68:1. O logotipo original é um wordmark preto
(2,0:1 sobre o terracota): ele recebe `filter: brightness(0) invert(1)` no header e no
rodapé, o que força branco puro seja qual for o arquivo de origem.

## Carrossel infinito (seção "A ação")

Três fotos (`foto-sante-3`, `-8`, `-9`) em laço contínuo, com a espiada da seguinte
aparecendo na borda — é o que comunica que a faixa não termina.

**Como o laço fecha sem salto:** a trilha contém **dois conjuntos idênticos** e desliza
exatamente `-50%` da própria largura. Como a metade corresponde a um conjunto inteiro,
o quadro final é igual ao inicial. O segundo conjunto é `aria-hidden` com `alt=""`, para
não repetir as descrições em leitor de tela.

**Espaçamento por `margin-right`, nunca por `gap`.** Com `gap`, o vão final do conjunto
não entra na conta da metade e o laço ganharia um degrau a cada volta. Com margem, cada
quadro ocupa `slide + vão` e a metade bate exata — verificado em **0,0px de desvio** a
390, 768, 1280 e 1440px.

O `main.js` mede a moldura e publica `--slide` (78% da largura, 82% em telas estreitas),
`--vao` e `--dur` (derivada do conjunto a 34 px/s). Um `ResizeObserver` remede.

### Pausa é obrigatória, não enfeite

Conteúdo em movimento automático por mais de 5s precisa de mecanismo de pausa
(WCAG 2.2.2). Estão cobertas todas as modalidades: `:hover` para mouse,
`:focus-within` para teclado e um **botão de pausa** de 44px para toque — que também
alterna `aria-pressed` e o rótulo. Com `prefers-reduced-motion` não há rotação: a faixa
vira um deslizador manual, as duplicatas somem e o botão desaparece junto.

## A formiga do contorno

Ao passar o mouse (ponteiro fino) ou tocar (mobile), uma formiga percorre o contorno
do botão e a linha branca nasce atrás dela. É a amarração visual da chamada da
campanha — *"Vem aí uma ação especial no formigueiro"*.

**Cada botão tem seu próprio caminho.** A pílula muda de largura conforme o rótulo,
então o `main.js` mede cada botão e gera o traçado de cantos arredondados na medida:

| Variável (por botão) | O que guarda |
|---|---|
| `--caminho` | o `path()` usado pelo `offset-path` da formiga |
| `--perimetro` | comprimento real, alimenta o `stroke-dasharray` |
| `--passeio` | duração, derivada do perímetro a 420 px/s (limitada a 1–2s) |

A formiga e a linha usam **a mesma duração e `linear`**, então ela caminha sempre na
ponta do traço. Um `ResizeObserver` remede quando o botão muda de tamanho — é assim que
o botão dentro do modal, que mede zero enquanto fechado, ganha seu caminho ao aparecer.

### O ícone

`img/formiga.png` (128×93, 7,4 KB) vem do arquivo enviado pela Sante, preparado assim:
recortado (o original tinha 512×512 com a formiga ocupando só 316×437 no centro),
pintado de branco com o alfa preservado e **girado 90°** — o desenho aponta para o
norte e o caminho espera +X, a direção que `offset-rotate: auto` alinha.

Ele entra como **máscara**, não como imagem: o alfa dá a silhueta e a cor vem de
`currentColor`, então a formiga acompanha o tom de cada botão. Há um `@supports`
guardando o `background-color` — sem máscara, pintar o retângulo inteiro viraria um
borrão branco.

Para trocar o ícone, mantenha as três condições: **fundo transparente, apontando para
a direita, proporção próxima de 1,38**.

### Detalhe que não é opcional

**`transform: translateY(-11px)` na formiga.** Como o `offset-rotate` já girou o
elemento, esse deslocamento é perpendicular à curva e joga a formiga para fora do traço.
Sem ele o corpo branco cai exatamente sobre a linha branca e **some dentro dela**.

### Gatilhos

- **Ponteiro fino:** `pointerenter` liga, `pointerleave` desliga. `focus`/`blur` também,
  para quem navega por teclado.
- **Toque:** `pointerdown` — a formiga parte no instante em que o dedo encosta e **nada
  é adiado**; o clique segue seu caminho normalmente. Atrasar um CTA para exibir enfeite
  seria trocar conversão por animação.
- **`prefers-reduced-motion`:** a trilha inteira é ocultada.
- Sem suporte a `offset-path`, só a formiga some — a linha continua sendo desenhada.

## Formulário em modal (só mobile)

Abaixo de 900px o formulário não aparece na página: qualquer CTA o abre como folha
inferior. Acima disso ele volta a ser inline no hero e os CTAs voltam a ser âncoras.

**O formulário não é duplicado.** O `main.js` move o *mesmo nó* entre o hero e
`#modalCorpo` conforme a largura — mover preserva os listeners, que vivem no elemento.
Dois formulários no DOM significariam ids repetidos e dois envios possíveis.

Sem JS, a regra que esconde o formulário no mobile não vale (ela é escopada em `.js`),
então ele segue inline e a âncora dos CTAs continua levando até ele.

O fechamento só esconde o modal depois da animação, e esse timeout é **sempre cancelado
ao abrir** — sem isso, tocar num CTA logo após fechar faria o modal abrir e sumir em
seguida, apagado pelo temporizador antigo.

---

## Formulário

Campos exatamente os da copy: **Primeiro nome · WhatsApp com DDD · E-mail**,
mais a autorização LGPD (obrigatória, nunca pré-marcada).

```js
const WEBHOOK_URL = '…/webhook/5137cdf9-…';  // n8n da agência
const FUNIL = 'sante';
const REDIRECT_OK = 'obrigado.html';          // vazio = sucesso inline
```

Payload: os 3 campos + `consentimento` + `utm_*`/`gclid`/`fbclid` + `funil`,
`cliente`, `origem_lead`, `pagina`, `submittedAt` + telemetria anti-bot
(`tempo_preenchimento`, `interacoes`, `token_humano`). Os honeypots
(`sobrenome_extra`, `confirme_email`) são removidos antes do envio.

**Filtro sugerido no n8n:** rejeite payload sem `token_humano` ou com
`tempo_preenchimento < 5`. Bot que faz POST direto no webhook não passa pela
página e chega sem esses campos.

---

## Contagem regressiva

Lê `data-inicio` e `data-fim` do bloco `#contagem`, com fuso explícito `-03:00`
para não depender do relógio de quem acessa. Três estados: conta até a abertura,
conta até o encerramento enquanto a ação está no ar, e depois exibe
"A ação foi encerrada." Sem JS ela some — e as datas no texto já comunicam o prazo.

---

## Regras de mobile que não podem ser desfeitas

Auditado em 320 / 360 / 390 / 430 / 768 / 1280 / 1920px nas duas páginas.

1. **Campos com `font-size: 16px`.** Abaixo disso o Safari do iOS dá zoom ao focar
   e prende a usuária num layout ampliado no meio do cadastro.
2. **`overflow-x: clip`, nunca `hidden`.** `hidden` cria contexto de rolagem e mata
   `position: sticky` descendente.
3. **Safe-area** (`--safe-l/r/b`) em tudo que é fixo: o documento usa
   `viewport-fit=cover`, então o recorte do aparelho precisa ser devolvido à mão.
4. **`min-width: 0` em item flex dentro de grid.** O padrão `auto` infla o mínimo
   da trilha e estoura a viewport nas telas estreitas.
5. **`.periodo` é `flex` com `flex-wrap`, não `inline-flex`.** Com inline-flex o
   texto não quebra e a tarja de datas estourava a 320px.
6. **`.nobreak` no hero.** Mantém o dois-pontos colado ao selo "20% OFF"; sem ele o
   sinal quebrava sozinho e ficava órfão no início da linha seguinte.
7. **Movimento reduzido revela tudo de imediato.** Quem pediu menos movimento não
   deve depender do observador de rolagem para ver o conteúdo.

---

## Manutenção

- **A copy é intocável** (diretriz 1). Alteração de texto só com nova versão
  aprovada — não edite frases direto no HTML.
- Fotos são todas retrato (~3:4). Ao trocar, mantenha a proporção ou ajuste o
  `aspect-ratio` nas regras `.hero-art img`, `.acao-foto img` e `.galeria img`.
- Todos os CTAs têm `id` e `data-cta` para mapear eventos sem tocar no código:
  `header`, `hero`, `formulario`, `por-que`, `faixas`, `urgencia`, `final`,
  `final-alternativo`, `flutuante-mobile`.
