# Plano de testes e falhas — Cotase

## Executar agora (local, na raiz)
```bash
python -m unittest discover -s cotacao-robo -v
python -m unittest discover -s cotase-leads -v
node --test cotacao-web/tests/*.test.mjs
python -m http.server 8000 --bind 127.0.0.1 --directory cotacao-web
```
Abrir http://127.0.0.1:8000/index.html. Validar pesquisa, navegação, rótulo DEMONSTRAÇÃO, unidades, teclado, celular, frete, quantidade mínima, ausência de ofertas e histórico. Node 20+ e Python 3.10+. Testes preparados, não declarar aprovação sem executar. Usar CI em PR e main após configurar GitHub Actions; sem secrets de produção.

## Matriz
| Camada | Cenários |
|---|---|
| Coleta | CSV real autorizado, encoding, separador, colunas alteradas, preço inválido, mudança de unidade, duplicata divergente, timeout/429/500, arquivo truncado |
| Comparação | produto incompatível, quantidade inválida, embalagem/múltiplo/mínimo, estoque insuficiente, frete desconhecido, imposto não confirmado, desconto, validade, empate, patrocínio sem influência |
| Leads | CNAE, cidade, inativos, duplicação, supressão, escape HTML/CSV, ZIP inválido ou grande, dados pessoais não publicados |
| API futura | schema, autorização por empresa, idempotência, paginação, concorrência, limites, precisão monetária |
| E2E futuro | busca → quantidade → comparar → demanda autorizada → proposta → confirmação |
| Recuperação | último snapshot válido, backup restaurado, rollback, falha de fila, duplicação de job |

## Carga (somente local/staging próprio autorizado)
Primeiro baseline 1 usuário; 10 simultâneos/30s; 25/60s; 50/60s apenas se estável e com orçamento. Usar k6 local (script em tests/load/local-smoke.js). Não apontar para Conab, Receita, fornecedores, Google ou produção. Medir p50/p95, erro, throughput, CPU/memória e banco. Metas provisórias para estático local: p95 < 500ms e falhas < 1%; API futura p95 < 800ms de leitura e < 1500ms de comparação para cesta padrão. Calibrar com hardware e tráfego real. Parar se taxa de erro > 5%, saturação, custo inesperado ou dados inconsistentes. Separar carga HTTP de renderização no navegador; usar Playwright para desempenho de UI e grandes catálogos sintéticos. Não afirmar capacidade de produção com benchmark local.

```bash
# terminal 1
python -m http.server 8000 --bind 127.0.0.1 --directory cotacao-web
# terminal 2 (k6 instalado)
k6 run tests/load/local-smoke.js
```

## Injeção de falhas
Usar mocks/fixtures e banco descartável. Simular: rede offline, timeout, HTTP 429/503, CSV malformado, disco sem espaço em diretório temporário, job interrompido antes de publicar, dois jobs concorrentes, banco indisponível, snapshot antigo, cache stale, frete indisponível. Esperado: erro observável, backoff limitado, sem duplicar linhas/cobranças, preservar dados anteriores, mostrar desatualização ou condição desconhecida, sem publicação parcial. Não provocar falha em serviços externos.

## Aceite e relatório
Registrar versão/commit, ambiente, dataset, comandos, status, latências e falhas, correções, riscos residuais. Bloquear publicação com dados fictícios sem identificação, custo incorreto, vazamento, quebra de autorização, falha de recuperação ou vulnerabilidade crítica/alta explorável. Antes de produção testar restauração de backup e plano de rollback.

## UX prioritária — fluxo único
Uma única busca pública por produto e cidade de entrega. Clicar em qualquer anúncio abre os detalhes e uma comparação na mesma página; quantidade começa preenchida, alternativas equivalentes atendendo a cidade são sugeridas automaticamente pelo custo total e o usuário pode escolher outra. Não criar páginas, abas ou dashboards públicos separados para comparar. A localização inicial é uma cidade sugerida/editável, não GPS obrigatório. Histórico é secundário e recolhido. Referências de mercado podem levar a ofertas equivalentes verificadas, mas não são anúncios comerciais e não geram promessa de economia. Manter demonstrações explicitamente identificadas e separadas de ofertas reais. O motor de cálculo permanece modular internamente. O comparador antigo redireciona para a busca. Testar clique em Morango, mudança de cidade, quantidade, seleção alternativa e ausência de ofertas.
