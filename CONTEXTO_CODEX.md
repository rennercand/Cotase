# Cotase — comparador de custo real B2B

> Direção atual (30/11/2026): o pilar central é conectar compradores e fornecedores, com busca, produtos, preços disponíveis e contato. Comparação e frete são secundários. Veja docs/FRONTEND.md na raiz do repositório; essa direção prevalece sobre as prioridades anteriores abaixo.


Objetivo: comparar o custo efetivo de abastecimento entre fornecedores; conectar produtores, fabricantes, distribuidores e comerciantes por ofertas e demandas como suporte, sem estoque, logística ou pagamento intermediado inicialmente. Marca e infraestrutura independentes da CandTech. Começar por hortifruti, insumos alimentícios e embalagens no eixo Ibiúna–Piedade–São Roque–Mairinque. Evoluir para indústria após validar uso local. Busca, anúncios orgânicos e contatos gratuitos. Monetização futura: publicidade segmentada, clique patrocinado válido ou lead qualificado (não cobrar duas vezes), destaque opcional. Não depender de AdSense.

Monorepositório privado rennercand/Cotase, com módulos separados cotacao-robo, cotacao-web e cotase-leads. O robô exporta JSON v1; o site consulta snapshot. Primeiro validar fonte real, unidade, licença e série. A demonstração incluída é fictícia. Depois adicionar catálogos de produtores com autorização e cadastro assistido (foto/PDF/CSV), ofertas, demandas, contato direto, SEO, histórico, alertas e publicidade. Não implementar cobrança antes de validar demanda. Meta experimental: 10 produtores, 15 compradores, 5 tabelas e 5 conexões reais.

## Próximo passo no Codex
1. Trabalhar no repositório existente Cotase, sem criar novos repositórios.
2. Rodar testes Python; baixar o CSV Conab real e ajustar mapeamento com dados reais, sem adivinhar campos.
3. Investigar FONTES.md; confirmar condições comerciais e registro de procedência antes de publicação.
4. Configurar pipeline diário e entrega do snapshot; manter último snapshot válido em falha.
5. Testar interface e evoluir para Next.js/Neon após validação comercial. Não alterar a CandTech.

## Aquisição e prospecção
Consulte cotase-leads/ESTRATEGIA_LEADS.md e FONTES_LEADS.md. Implementado MVP local de importação CSV/ZIP Receita, classificação e exportação privada. Validar leiaute e regras CNAE antes de produção. Evoluir para CRM autenticado, SEO indexável e formulários de demanda autorizados. Separar lead potencial de intenção real; não publicar listas, não enviar mensagens automaticamente e não alterar CandTech. Medir conexões reais antes de monetizar.

## Direção revisada — prioridade máxima
Leia docs/PRODUTO.md e docs/ROADMAP.md. Existe comparador estático demonstrativo em cotacao-web/index.html e motor compare.mjs. Referências públicas e ofertas comerciais reais são dados distintos; preço desconhecido não é zero. Ranking por custo total, nunca por patrocínio. Validar catálogos e compras reais antes de API, otimização de cesta, anúncios ou expansão. Executar testes e plano de carga/falhas/pentest defensivo conforme docs/TESTES.md e docs/SEGURANCA.md.

## UX prioritária — fluxo único
Uma única busca pública por produto e cidade de entrega. Clicar em qualquer anúncio abre os detalhes e uma comparação na mesma página; quantidade começa preenchida, alternativas equivalentes atendendo a cidade são sugeridas automaticamente pelo custo total e o usuário pode escolher outra. Não criar páginas, abas ou dashboards públicos separados para comparar. A localização inicial é uma cidade sugerida/editável, não GPS obrigatório. Histórico é secundário e recolhido. Referências de mercado podem levar a ofertas equivalentes verificadas, mas não são anúncios comerciais e não geram promessa de economia. Manter demonstrações explicitamente identificadas e separadas de ofertas reais. O motor de cálculo permanece modular internamente. O comparador antigo redireciona para a busca. Testar clique em Morango, mudança de cidade, quantidade, seleção alternativa e ausência de ofertas.

