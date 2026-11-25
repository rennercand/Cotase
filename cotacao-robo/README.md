# Cotase — Robô

Python 3.10+, sem dependências externas. Coleta CSV da Conab/Prohort, normaliza, valida e mantém histórico JSON. O adaptador de produção é experimental: o cabeçalho do CSV real ainda precisa ser conferido.

```bash
python -m unittest -v
python coletor.py --demo --out data/demo.json
python coletor.py --conab --out data/quotes.json
# alternativa: baixar manualmente o CSV oficial
python coletor.py --csv caminho.csv --out data/quotes.json
```

Se o CSV mudar, inspecione o cabeçalho e use --mapping mapping.json. Exemplo: {"product":"Produto", "market":"Central", "date":"Data", "price":"Preço comum", "unit":"Unidade"}. Se a fonte documentar unidade única, use --default-unit kg. Nunca suponha kg ou converta caixa sem peso comprovado. CSV local deve ser realmente da Conab; outros fornecedores precisam de adaptadores próprios. A coleta rejeita lotes com linhas inválidas ou conflitos e preserva o snapshot anterior.

## Integração com site
Copie data/quotes.json para ../cotacao-web/data/quotes.json. O site lê o contrato JSON v1, sem credenciais. Para demonstração, copie data/demo.json (sinalizado como fictício). O snapshot contém data observada, coleta, origem, mercado, unidade, variedade, preço, tipo, moeda e id estável. Referências não são ofertas de fornecedores.

## Automação
No servidor, configure cron uma vez por dia após divulgação da fonte (exemplo 19h de Brasília; ajuste TZ do servidor). Execute python /caminho/coletor.py --conab --out /caminho/data/quotes.json. Somente depois de sucesso publique o JSON no site ou bucket. Não há cron ativo nesta entrega. Futuramente, catálogos autorizados poderão rodar de 3 em 3 horas; respeite limites e horários reais de atualização. Em produção: retries com backoff, ETag, alertas, lock contra execução simultânea e banco PostgreSQL.

Veja [FONTES.md](FONTES.md) e [AGENTS.md](AGENTS.md).
