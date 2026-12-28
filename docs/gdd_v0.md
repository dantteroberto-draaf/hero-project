# GDD v0 — [Nome Provisório]

> **Status:** v0.1 — Base consolidada para início do desenvolvimento  
> **Gênero:** RPG Assíncrono / Idle Social de Super-Heróis (Mobile-first + Web)  
> **Tom:** Sátira cômica brasileira (itens, títulos, missões e vilões bem-humorados)  
> **Plataformas:** Mobile (foco principal via Capacitor) e Web (mesmo código responsivo)
> **Documentos complementares:** [arquitetura_tecnica_v0.md](file:///C:/Users/dantt/.gemini/antigravity/brain/9186fb43-21a0-49e5-a7dc-9e93037cafcb/arquitetura_tecnica_v0.md) · [handoff_proximos_passos.md](file:///C:/Users/dantt/.gemini/antigravity/brain/9186fb43-21a0-49e5-a7dc-9e93037cafcb/handoff_proximos_passos.md)

---

## 1. Visão Geral e Proposta de Valor

Um sucessor espiritual de *Hero Zero* pensado para o público brasileiro contemporâneo, focado em sessões rápidas no celular, humor ácido/satírico e competição justa (sem *pay-to-win* abusivo e sem *loot boxes* pagas).

### Pilares do Jogo
1. **Humor e Identidade Brasileira:** Vilões baseados no folclore brasileiro (reimaginados como supervilões de quadrinhos), cenários inspirados em regiões/bairros do Brasil, itens absurdos e títulos cômicos.
2. **Expressão Visual (Poses + Trajes):** Personalização profunda inspirada em super-heróis clássicos e na cultura brasileira, com **poses de herói selecionáveis** que refletem dinamicamente os itens equipados.
3. **Competição Justa:** Microtransações focadas em cosméticos, Passe de Temporada e qualidade de vida — jogadores *free-to-play* conseguem competir de verdade.
4. **Sessões Curtas, Retenção Longa:** Jogar 5 a 15 minutos por dia é suficiente para progredir, participar do Time e disputar rankings e eventos.

---

## 2. Loop Principal de Jogo (Core Loop)

```mermaid
flowchart TD
    A["Fazer Missões (Energia + Tempo)"] --> B["Ganhar XP, Moedas e Itens"]
    B --> C["Equipar Trajes e Treinar Atributos"]
    C --> D["Duelos PvP / Revanches / Ameaças Nacionais"]
    D --> E["Subir em Ligas, Rankings e Ajudar o Time"]
    E --> F["Desbloquear Títulos, Poses e Passe de Temporada"]
    F --> A
```

---

## 3. Sistemas Principais (Base inspirada em Hero Zero)

### 3.1. Personagem e Atributos
Cada jogador cria seu super-herói (aparência base + nome + título cômico). Os 4 atributos principais são:
* **Força:** Aumenta o dano base nos duelos e contra chefões.
* **Resistência:** Aumenta a vida máxima (HP) e reduz o dano recebido.
* **Malandragem:** Aumenta a chance de esquiva e de acertar golpes críticos (calculada de forma relativa comparando com a Malandragem do adversário em combate).
* **Sorte:** Aumenta a chance de ativar efeitos especiais de equipamentos em combate (também comparada com a Sorte do adversário) e melhora a qualidade dos drops em missões.

### 3.2. Missões
* Divididas por **Regiões/Zonas brasileiras** desbloqueadas conforme o nível (ex.: *Subúrbio Tranquilo*, *Centro Caótico*, *Litoral Turístico*, *Sertão Escaldante*, *Mata Fechada*).
* **Tipos de missão:**
  * *Missões de Tempo:* Gastam energia, duram alguns minutos e dão XP, moedas e chance de dropar equipamentos.
  * *Missões de Combate:* Luta rápida contra capangas ou vilões folclóricos locais (ex.: *Boto Sedutor de Baile*, *Saci do Apagão*, *Cuca do Laboratório*, *Curupira Guardião do Asfalto*).
* **Patrulha do Dia (Checklist Diário):** 3 tarefas rápidas (ex.: 2 missões, 1 treino, 1 duelo) que avançam o Passe de Temporada e mantêm a ofensiva diária.
* **Recarga Instantânea de Energia e Coragem:** Caso o jogador não queira esperar a regeneração natural, pode comprar recarga instantânea de **Energia** (missões) e **Coragem** (duelos) usando **Pilas** (moeda comum), com limite de **até 2 recargas por dia** — mantendo o progresso ágil sem virar *pay-to-win*.

### 3.3. Treinos
* Sistema para evoluir os 4 atributos base usando sessões cronometradas que consomem **Energia de Treino** (`10`/dia, renova às 00h BRT) — **não custa Pilas**.
* O jogador escolhe qual atributo focar, moldando sua *build* (ex.: tanque de Resistência vs. crítico de Malandragem).

### 3.3.1. Lojinha da Dona Márcia
* Vitrine com **9 ofertas aleatórias (grade 3×3)** de equipamentos (maioria em **Pilas**, raras/épicas eventualmente em **Churros**).
* Botão **"Novas Ofertas!"**: **grátis 1 vez por dia** (reset às 00h BRT) ou atualização imediata gastando **2 Churros**.

### 3.4. Duelos (PvP Assíncrono) e Revanche
* Combate automático por turnos **calculado 100% no servidor** (evita trapaças) e reproduzido com animação/log divertido na tela.
* Consome *Coragem/Vigor de Duelo* (recarrega ao longo do tempo).
* **Sistema de Revanche:** Ao perder uma defesa enquanto está offline, o jogador recebe um alerta de *Revanche* (válido por 24h) que concede pontos extras de Honra/Liga ao devolver a derrota.

### 3.5. Times (Guildas) e Disputa de Territórios
* Jogadores se juntam em **Times** com nome, lema, brasão customizável e chat/mural interno.
* **Base do Time:** Membros doam moedas do jogo para evoluir melhorias coletivas (mais XP em missões, mais capacidade de membros, bônus de treino).
* **Disputa de Territórios (Semanal):** Times competem por pontos acumulados na semana para controlar regiões do mapa do Brasil. O Time líder estampa seu emblema no território e garante um bônus leve (ex.: +5% de moedas/XP) durante a semana seguinte.

### 3.6. Rankings e Ligas Sazonais
* **Ranking Geral:** Jogadores (por nível/honra) e Times.
* **Ligas Mensais (Temporadas):** Para evitar que novatos fiquem sem perspectiva contra veteranos, todos competem em divisões (*Bairro → Cidade → Estado → Nacional → Lenda*). Ao final do mês, todos ganham recompensas proporcionais à liga (títulos, cosméticos, moeda premium), sem resetar o progresso permanente da conta.

### 3.7. Energéticos (Boosters Temporários)
O jogador pode manter até **1 energético ativo de cada categoria** simultaneamente (duração sugerida na v0: **7 dias**, renovável):

| Categoria | Efeito | Tier 1 (Pilas) | Tier 2 (Pilas) | Tier 3 (Churros) |
| :--- | :--- | :---: | :---: | :---: |
| **Energético de Habilidades** | Aumenta todos os 4 atributos | +10% | +15% | +20% |
| **Energético de Coragem** | Acelera regeneração de Coragem | +10% | +15% | +20% |
| **Energético de Energia** | Acelera regeneração de Energia | +10% | +15% | +20% |

* **Equilíbrio Anti-P2W:** A diferença entre o Tier 2 (comprável com **Pilas**) e o Tier 3 (**Churros**) é de apenas **5%**, e o custo em Churros do Tier 3 é propositalmente baixo para que jogadores *free-to-play* também consigam mantê-lo ativo por períodos usando os Churros ganhos jogando.

---

## 4. Diferenciais e Mecânicas de Retenção / Viralização

### 4.1. Personalização, Trajes e Poses Dinâmicas
* **Slots de equipamento:** Cabeça/Máscara, Capa, Traje (peça única: tronco e pernas), Arma/Acessório de Mão, Cinto, Botas.
* **Sistema de Transmog (Visual vs. Status):** O jogador pode usar os status de um item forte mantendo a aparência de outro traje que achou mais bonito/engraçado.
* **Poses de Herói no Menu:** O jogador escolhe poses icônicas de super-herói (ex.: *Mãos na Cintura Clássica*, *Pouso de Herói*, *Braços Cruzados*, *Pose Dramática de Anime*, *Samba/Ginga Heroica*).
* **Abordagem técnica:** Personagem estruturado em **rigging 2D / camadas modulares** (ex.: **Rive** integrado ao React), permitindo que qualquer peça equipada acompanhe automaticamente todas as poses sem precisar redesenhar cada combinação.

### 4.2. Gerador de "Capa de HQ" Compartilhável (Viralização)
* Botão direto na tela do herói: **"Gerar Capa de HQ"**.
* Exporta uma imagem pronta para Stories/TikTok/WhatsApp/Discord contendo:
  * O herói na pose atual com seus trajes equipados;
  * Nome do herói + Título cômico (ex.: *"O Vingador do Boleto"*);
  * Nome do Time, Nível e uma manchete satírica gerada automaticamente (ex.: *"Edição #18: Salvou o churrasco de domingo do Curupira!"*).

### 4.3. Ameaças Nacionais (Chefão Mundial Cooperativo)
* Evento semanal (duração de 24h a 48h): um chefão folclórico gigante ameaça o Brasil (ex.: *Boitatá em Chamas*, *Mula Sem Cabeça Turbo*, *Mapinguari da Selva*).
* Todo o servidor ataca o mesmo chefe com barra de vida compartilhada.
* Se derrotado, **todos os participantes** recebem recompensas; os maiores causadores de dano (individual e por Time) ganham troféus/títulos exclusivos.

---

## 5. Economia e Monetização (Justa e Adequada ao ECA Digital)

> [!IMPORTANT]
> **Regra de ouro:** Nenhuma *loot box*, roleta ou caixa surpresa paga com dinheiro real ou moeda premium (em total conformidade com a Lei nº 15.211/2025 — ECA Digital). Toda compra entrega exatamente o que está anunciado.

### Moedas
* **Pilas (Moeda Comum):** Ganhas em missões, vendas de itens e duelos. Usadas em treinos, loja comum, recargas diárias de Energia/Coragem e doações ao Time.
* **Churros (Moeda Premium):** Comprados com dinheiro real e também obtidos em pequenas quantidades jogando (Patrulha do Dia, Ligas, Ameaças Nacionais). Usados em cosméticos, Passe de Temporada e Energéticos Tier 3 (custo acessível).

### Fontes de Receita
1. **Passe de Temporada (Mensal):** Trilha gratuita + trilha paga com recompensas 100% visíveis antecipadamente (trajes cosméticos temáticos, poses exclusivas, títulos, molduras de Capa de HQ e moedas).
2. **Loja Cosmética Direta:** Poses de herói, skins/trajes visuais, fundos de perfil, efeitos/auras e brasões extras para Times.
3. **Assinatura VIP (Qualidade de Vida):** Preço acessível oferecendo conveniência sem quebrar o equilíbrio PvP:
   * Fila automática de treinos;
   * Mais slots de inventário;
   * Remoção de anúncios opcionais;
   * Sem venda ilimitada de energia ou atributos diretos.
4. **Anúncios Recompensados (Opcional para F2P):** Assistir a um anúncio curto para reduzir tempo de missão ou ganhar um recarregamento limitado por dia.

---

## 6. Direção de Arte (Definida)

* **Estilo escolhido:** **HQ / Quadrinhos Pop** — contornos pretos marcantes, cores vibrantes, sombras chapadas e onomatopeias visuais nos duelos (*"POW!"*, *"ZAP!"*, *"TAPA!"*).
* **Por que funciona bem:** Combina diretamente com o **Gerador de Capa de HQ** compartilhável, destaca a sátira dos trajes brasileiros e se adapta muito bem a rigging 2D vetorial (Rive/SVG).

---

## 7. Arquitetura Técnica (Planejamento Inicial)

* **Frontend (Mobile-first + Web):** React + TypeScript + Tailwind CSS.
  * Layout desenhado em **orientação horizontal (landscape 16:9, estilo *Hero Zero*)**, adaptável a celulares na horizontal (via Capacitor) e navegadores desktop.
  * **Capacitor** para empacotar como Android/iOS mantendo 100% do desenvolvimento testável no navegador do PC.
  * **Rive (`@rive-app/react-canvas`)** ou SVG em camadas para o personagem e poses.
* **Backend e Banco de Dados:** Node.js/TypeScript + **Supabase** (PostgreSQL + Auth + Storage + Edge Functions ou API Node dedicada).
  * Toda lógica crítica (timers de missão/treino, consumo de energia, cálculo de duelo, recompensas e ranking) roda exclusivamente no servidor (autoritativo) para impedir fraudes no cliente.

---

## 8. Recorte de Escopo — MVP (Fase 1) vs. Pós-MVP

| Fase | Entregas Principais |
| :--- | :--- |
| **Fase 1 (MVP Jogável)** | Login/cadastro, criação de herói (aparência básica + 2 poses iniciais), atributos, missões (1–2 regiões), recarga diária de Energia/Coragem com Pilas, treinos, energéticos (3 categorias × 3 tiers), inventário/equipamentos, duelos PvP assíncronos e ranking de jogadores. |
| **Fase 2 (Social e Retenção)** | Times (criação, chat/mural, melhorias), ranking de times, sistema de Revanche, Patrulha do Dia e Gerador de Capa de HQ. |
| **Fase 3 (Eventos e Monetização)** | Ameaças Nacionais (chefão mundial), Disputa de Territórios, Ligas Sazonais, Passe de Temporada, loja cosmética e VIP. |
| **Fase 4 (Expansão)** | Novas regiões brasileiras (e futuras regiões internacionais), mais vilões folclóricos, novas poses e empacotamento final nas lojas mobile via Capacitor. |

---

## 9. Decisões em Aberto para v0.1

- [ ] **Nome oficial do jogo**
- [x] **Estilo de arte escolhido** — HQ / Quadrinhos Pop
- [x] **Nomes temáticos das moedas e atributos** — Força, Resistência, Malandragem, Sorte | Pilas e Churros
- [x] **Fórmula inicial de combate e progressão de XP** — detalhadas em [arquitetura_tecnica_v0.md](file:///C:/Users/dantt/.gemini/antigravity/brain/9186fb43-21a0-49e5-a7dc-9e93037cafcb/arquitetura_tecnica_v0.md)
