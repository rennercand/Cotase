# Cotase

Comparador de custo real de abastecimento B2B, independente da CandTech. Monorepositório privado com três módulos independentes: robô Python, site estático e prospecção interna.

## Teste local
```bash
cd cotacao-robo
python -m unittest -v
python coletor.py --demo --out data/demo.json
cd ../cotacao-web
python -m http.server 8000
```
Abra http://localhost:8000. A amostra do site é fictícia.

Leia [CONTEXTO_CODEX.md](CONTEXTO_CODEX.md), [FONTES.md](cotacao-robo/FONTES.md) e os AGENTS.md. Nenhum deploy ou cron está ativo. Não alterar CandTech.

## Prospecção interna
Veja [cotase-leads/README.md](cotase-leads/README.md) e [estratégia de aquisição](cotase-leads/ESTRATEGIA_LEADS.md). Execute `cd cotase-leads && python -m unittest -v && python leads.py --demo`. Saídas locais privadas em exports/; nenhum contato automático.

## Direção do produto
Leia [PRODUTO](docs/PRODUTO.md), [ROADMAP](docs/ROADMAP.md), [TESTES](docs/TESTES.md) e [SEGURANÇA](docs/SEGURANCA.md). Compare ofertas fictícias em `/comparar.html`; referências públicas não são ofertas. Execute `node --test cotacao-web/tests/*.test.mjs` na raiz.
