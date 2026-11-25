# Inventário de fontes — 25/11/2026

Separar **referência de mercado**, **oferta comercial efetiva** e **índice**. Não misturar valores de varejo e atacado; respeitar variedade, unidade, região, tributos, frete e data. Acesso público não equivale automaticamente a licença comercial, especialmente num site com anúncios. Conferir termos, robots.txt, licença e condições de redistribuição; registrar autorização. Nunca contornar login, CAPTCHA ou bloqueios.

| Prioridade | Fonte e link | Dados | Estratégia / frequência | Situação |
|---|---|---|---|---|
| P0 | [Conab Prohort – arquivos](https://www.gov.br/conab/pt-br/atuacao/informacoes-agropecuarias/hortigranjeiros-prohort/arquivo-de-dados/arquivos-de-dados) | Hortifruti, preços de atacado por praça | CSV diário; descobrir link mais recente | Adaptador inicial; CSV real não validado; página temporária durante restabelecimento do sistema |
| P0 | [Conab Prohort – programa](https://www.gov.br/conab/pt-br/atuacao/informacoes-agropecuarias/hortigranjeiros-prohort/prohort) | Séries históricas, centrais | Exportação oficial | Investigar formato permanente |
| P0 | [Conab preços de mercado](https://consultaprecosdemercado.conab.gov.br/) | Preços agropecuários | Exportação/API oficial quando disponível; diária/semanal conforme série | Página autoriza reprodução com fonte Conab; confirmar abrangência para cada dataset |
| P0 | [CEAGESP](https://ceagesp.gov.br/cotacoes/) e [interior](https://ceagesp.gov.br/cotacoes/interior) | Referência atacadista | Diário; preferir exportação Prohort | Verificar licença de redistribuição direta |
| P0 | Produtores de Ibiúna/Piedade; compradores de São Roque/Mairinque | Ofertas reais, estoque, mínimo, validade, entrega | CSV/formulário, confirmação diária, autorização explícita | Captar manualmente; não publicar dados pessoais sem consentimento |
| P0 | [CAISP – registro OCESP](https://www.sistemaocesp.coop.br/?a=cooperativas&c=2302) | Cooperativa de hortaliças de Ibiúna | Parceria, catálogo autorizado | Prospectar; não é feed de preço confirmado |
| P1 | [Compras.gov.br – dados abertos](https://www.gov.br/compras/pt-br/cidadao/portal-de-dados-abertos/portal-de-dados-abertos) | Preços praticados em compras públicas, CATMAT/CATSER | API oficial; diária | Referência contratual, não oferta comercial; filtrar unidade e data |
| P1 | [PNCP](https://www.gov.br/pncp/pt-br/acesso-a-informacao/dados-abertos) | Contratações e atas | API oficial; diária | Não tratar estimativas como valores contratados |
| P1 | Distribuidores de farinha, chocolate e embalagens | Preço de oferta, quantidade mínima | Feed/API/CSV autorizado, até 3/3h conforme atualização | A negociar; sem robô ativo |
| P2 | [CEPEA Hortifrúti](https://cepea.org.br/br/hortifruti.aspx) | Indicadores e séries | Consulta conforme frequência | Licença CC BY-NC 4.0 indicada pelo CEPEA; não republicar em produto comercial sem autorização adicional |
| P2 | [IBGE IPP](https://www.ibge.gov.br/estatisticas/economicas/precos-e-custos/9282-indice-de-precos-ao-produtor.html) / [SIDRA](https://www.ibge.gov.br/SIDRA) | Índices industriais | API oficial, mensal | Índice, não preço unitário |
| P2 | [ANP dados abertos](https://www.gov.br/anp/pt-br/centrais-de-conteudo/dados-abertos) | Combustíveis, logística | Arquivos oficiais; conforme série | Contexto de custo; não confundir preços de varejo e distribuição |

CSV localizado na página da Conab na data da pesquisa: https://www.gov.br/conab/pt-br/atuacao/informacoes-agropecuarias/hortigranjeiros-prohort/arquivo-de-dados/precos_diarios_20261124.csv. O índice indicava período 26/10 a 24/11/2026. O conteúdo não foi acessível no ambiente de execução; não assumir esquema ou disponibilidade futura.

## Próximas verificações por fonte
- Identificar licença e autorização comercial; guardar evidência e data.
- Validar amostra real e dicionário de campos; mapear unidade e praça, inclusive CEP/região se fornecidos.
- Registrar frequência oficial, contato, URL de origem, limites, versão de parser, erros e última coleta bem-sucedida.
- Separar anúncios patrocinados das referências; jamais apresentar um indicador como preço disponível para compra.
